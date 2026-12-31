import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportPrepared,
  IAutoMovieExportTimeline,
  IAutoMovieResult,
  IAutoMovieSequenceDisplayPlay,
} from "@automovie/interface";
import { describe, test, vi } from "vitest";

import { run } from "../../commandLine/run";
import { exportRequest, exportSource } from "../test/export";
import type { IExportCommandOutput } from "./IExportCommandOutput";
import { runExportCommand } from "./runExportCommand";

describe("export through the production executable", (): void => {
  test("preview reports the granted loss and strict mode refuses it before publication", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-loss-"));
    const interrupts: number = process.listenerCount("SIGINT");
    const terminations: number = process.listenerCount("SIGTERM");
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), path.join(root, "source"), { recursive: true });
      const args: string[] = ["--module", "source/loss.ts"];
      const preview: IExportCommandOutput = await runExportCommand(root, [...args, "--preview"]);
      assert.equal(preview.exitCode, 0);
      const report: IAutoMovieExportReport = JSON.parse(preview.line);
      assert.deepEqual(report.request.allow, [{ feature: "audio", loss: "unsupported", source: ["track", "dialogue"] }]);
      assert.deepEqual(report.outcomes.filter((entry: IAutoMovieExportOutcome): boolean => entry.status !== "preserved"), [{
        feature: "audio", status: "unsupported", source: ["track", "dialogue"], destination: null,
        evidence: [{ type: "unknown", metric: null, reason: "No audio track in the target." }],
      }]);
      for (const mode of [["--preview"], ["--out", "delivery"]]) {
        const output: IExportCommandOutput = await runExportCommand(root, [...args, "--strict", ...mode]);
        assert.equal(output.exitCode, 1);
        const refusal: IAutoMovieResult.IFailure<IAutoMovieExportReport, IAutoMovieExportError> = JSON.parse(output.line);
        assert.deepEqual(refusal.value.request.allow, []);
        assert.deepEqual(refusal.errors.map((entry: IAutoMovieExportError): unknown[] =>
          [entry.domain, entry.kind, entry.path, entry.value]), [["export", "loss", '["track","dialogue"]', "audio"]]);
        assert.deepEqual(await fs.readdir(root), ["source"]);
        assert.equal(process.listenerCount("SIGINT"), interrupts);
        assert.equal(process.listenerCount("SIGTERM"), terminations);
      }
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("publishes a file with a missing required feature and names it, which strict mode refuses", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-finding-"));
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      // A box has no skin to write.
      await fs.writeFile(path.join(root, "finding.mjs"), [
        'export { exportSource } from "./exportSource";',
        'import * as exportRequestModule from "./exportRequest";',
        'export const exportRequest = { ...exportRequestModule.exportRequest, required: [...exportRequestModule.exportRequest.required, "skin"] };',
      ].join("\n"));
      const args: string[] = ["--module", "finding.mjs", "--report", "audit.json", "--out"];
      const texts = vi.spyOn(JSON, "stringify");
      let output: IExportCommandOutput;
      let written: number;
      try {
        output = await runExportCommand(root, [...args, "delivery"]);
        written = texts.mock.results.filter(({ value }): boolean => value === output.line).length;
      } finally {
        texts.mockRestore();
      }
      assert.equal(output.exitCode, 0, output.line);
      // The size check, the file and the answer share one text of the report.
      assert.equal(written, 1);
      const told: IAutoMovieExportError[] = JSON.parse(output.line).findings;
      assert.deepEqual(told.map(({ kind, path: at, value }: IAutoMovieExportError): unknown[] => [kind, at, value]), [["loss", "required", "skin"]]);
      assert.equal(await fs.readFile(path.join(root, "delivery", "audit.json"), "utf8"), output.line);
      const clean: IExportCommandOutput = await runExportCommand(root, ["--module", "index.ts", "--out", "clean"]);
      assert.equal(clean.exitCode, 0);
      assert.equal(JSON.parse(clean.line).findings, undefined);
      assert.deepEqual(
        await fs.readFile(path.join(root, "delivery", "scene.glb")),
        await fs.readFile(path.join(root, "clean", "scene.glb")),
      );
      const strict: IExportCommandOutput = await runExportCommand(root, [...args, "refused", "--strict"]);
      assert.equal(strict.exitCode, 1);
      assert.deepEqual(JSON.parse(strict.line).errors, told);
      await assert.rejects(fs.stat(path.join(root, "refused")), { code: "ENOENT" });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test.each(["preview", "sidecar", "aggregate", "write"] as const)(
    "reports one failure including cleanup for %s and keeps files that were written whole",
    async (phase: "preview" | "sidecar" | "aggregate" | "write"): Promise<void> => {
      const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-cleanup-"));
      try {
        await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
        await fs.writeFile(path.join(root, "release.mjs"), [
          'import * as exportSourceModule from "./exportSource";',
          'export { exportRequest } from "./exportRequest";',
          'export const exportSource = { acquire(request) {',
          '  return { ...exportSourceModule.exportSource.acquire(request), release() { throw new Error("release refused"); } };',
          '} };',
        ].join("\n"));
        await fs.writeFile(path.join(root, "aggregate.mjs"), [
          'export { exportRequest } from "./exportRequest";',
          'export const exportSource = { acquire() {',
          '  const primary = new Error("initial failure");',
          '  throw new AggregateError([primary, new Error("cleanup refused")], "delivery failed", { cause: primary });',
          '} };',
        ].join("\n"));
        const script: string = phase === "aggregate" ? "aggregate.mjs" : "release.mjs";
        const mode: string[] = phase === "preview" ? ["--preview"] : ["--out", "delivery"];
        if (phase === "sidecar") {
          const exact: IExportCommandOutput = await runExportCommand(root, ["--module", "index.ts", "--out", "layout"]);
          assert.equal(exact.exitCode, 0);
          const bytes: number = (await fs.stat(path.join(root, "layout", "scene.glb"))).size;
          mode.push("--report", "audit.json", "--maximum-bytes", String(bytes));
        }
        const result: IExportCommandOutput = await runExportCommand(root, ["--module", script, ...mode]);
        assert.equal(result.exitCode, 1);
        const line: string = result.line;
        assert.equal(JSON.parse(line).success, false);
        if (phase === "aggregate") assert.match(line, /initial failure.*cleanup refused/u);
        if (phase === "sidecar") assert.match(line, /audit report exceed.*release refused/u);
        if (phase === "write") assert.match(line, /source\.release/u);
        if (phase === "preview") assert.match(line, /release refused/u);
        if (phase === "write") {
          // The bytes are those of the same export with a source that is released.
          const clean: IExportCommandOutput = await runExportCommand(root, ["--module", "index.ts", "--out", "clean"]);
          assert.equal(clean.exitCode, 0);
          assert.deepEqual(
            await fs.readFile(path.join(root, "delivery", "scene.glb")),
            await fs.readFile(path.join(root, "clean", "scene.glb")),
          );
        } else await assert.rejects(fs.stat(path.join(root, "delivery")), { code: "ENOENT" });
      } finally {
        await fs.rm(root, { recursive: true });
      }
    });

  test("charges the exact UTF-8 sidecar size independently of the valid GLB layout", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-sidecar-"));
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      await fs.writeFile(path.join(root, "utf.mjs"), [
        'export { exportSource } from "./exportSource";',
        'import * as exportRequestModule from "./exportRequest";',
        'export const exportRequest = { ...exportRequestModule.exportRequest, target: { ...exportRequestModule.exportRequest.target, recipient: "Cinéma" } };',
      ].join("\n"));
      const args: string[] = ["--module", "utf.mjs", "--maximum-bytes"];
      const baseline: IExportCommandOutput = await runExportCommand(root, [...args, "9999", "--out", "plain"]);
      assert.equal(baseline.exitCode, 0);
      const bytes: number = (await fs.stat(path.join(root, "plain", "scene.glb"))).size;
      assert.ok(Buffer.byteLength(baseline.line) > baseline.line.length);
      const exact: number = bytes + Buffer.byteLength(baseline.line);
      // Keep the serialized limit at four digits in all three reports.
      assert.ok(1000 <= exact - 1 && exact <= 9999 && bytes < exact - 1);
      const short: IExportCommandOutput = await runExportCommand(root, [
        ...args, String(exact - 1), "--out", "short", "--report", "audit.json",
      ]);
      assert.equal(short.exitCode, 1);
      assert.match(short.line, /audit report exceed/u);
      await assert.rejects(fs.stat(path.join(root, "short")), { code: "ENOENT" });
      const full: IExportCommandOutput = await runExportCommand(root, [
        ...args, String(exact), "--out", "exact", "--report", "audit.json",
      ]);
      assert.equal(full.exitCode, 0);
      const audit: Buffer = await fs.readFile(path.join(root, "exact", "audit.json"));
      assert.equal(audit.toString("utf8"), full.line);
      assert.equal(audit.length + (await fs.stat(path.join(root, "exact", "scene.glb"))).size, exact);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("publishes a cut as one .otio file and refuses its losses in strict mode", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-timeline-"));
    try {
      // One 24-frame shot whose take is bound in cut.mjs and missing in lost.mjs.
      const entry: IAutoMovieSequenceDisplayPlay = {
        type: "play",
        entryId: "play-0",
        start: 0,
        end: 1,
        activeStart: 0,
        activeEnd: 1,
        filler: null,
        play: {
          shotId: "a",
          playbackRate: 1,
          central: { start: 0, end: 1, duration: 1 },
          trim: { start: 0, end: 1, duration: 1 },
          played: 1,
          transition: null,
        },
      };
      const timeline: Omit<IAutoMovieExportTimeline, "media"> = {
        name: "Cut",
        frameRate: { numerator: 24, denominator: 1 },
        cut: [{ ...entry, liveFrames: [0, 24] }],
        sequence: {
          id: "cut",
          name: null,
          rate: { numerator: 24, denominator: 1 },
          duration: 1,
          entries: [entry],
        },
        markers: [],
      };
      for (const [name, media] of [
        ["cut.mjs", { type: "delivered", path: "film.mp4" }],
        ["lost.mjs", { type: "shots", shots: {} }],
      ] as const)
        await fs.writeFile(
          path.join(root, name),
          `export const exportTimeline = ${JSON.stringify({ ...timeline, media })};`,
        );
      await fs.writeFile(
        path.join(root, "both.mjs"),
        'export { exportTimeline } from "./cut.mjs";\nexport const exportSource = { acquire: () => null };',
      );
      const preview: IExportCommandOutput = await runExportCommand(root, ["--module", "lost.mjs", "--preview"]);
      assert.equal(preview.exitCode, 0);
      const losses: { kind: string; path: string }[] = JSON.parse(preview.line).losses;
      assert.deepEqual(losses.map(({ kind, path: at }: { kind: string; path: string }): string[] => [kind, at]), [["media", "cut[0]"]]);
      const strict: IExportCommandOutput = await runExportCommand(root, ["--module", "lost.mjs", "--strict", "--out", "lost"]);
      assert.equal(strict.exitCode, 1);
      assert.equal(JSON.parse(strict.line).errors[0].kind, "loss");
      const args: string[] = ["--module", "cut.mjs", "--strict", "--report", "audit.json"];
      const full: IExportCommandOutput = await runExportCommand(root, [...args, "--out", "cut"]);
      assert.equal(full.exitCode, 0);
      const otio: Buffer = await fs.readFile(path.join(root, "cut", "timeline.otio"));
      assert.equal(JSON.parse(otio.toString("utf8")).OTIO_SCHEMA, "Timeline.1");
      assert.equal(JSON.parse(full.line).file.bytes, otio.length);
      assert.equal(await fs.readFile(path.join(root, "cut", "audit.json"), "utf8"), full.line);
      const exact: number = otio.length + Buffer.byteLength(full.line);
      assert.equal((await runExportCommand(root, [...args, "--out", "fit", "--maximum-bytes", String(exact)])).exitCode, 0);
      for (const refused of [
        [...args, "--out", "short", "--maximum-bytes", String(exact - 1)],
        ["--module", "both.mjs", "--preview"],
      ])
        assert.equal((await runExportCommand(root, refused)).exitCode, 1);
      const foreign: IExportCommandOutput = await runExportCommand(root, [...args, "--out", "short", "--format", "glb"]);
      assert.equal(foreign.exitCode, 1);
      assert.match(JSON.parse(foreign.line).errors[0].reason, /"glb".*: otio \(\.otio\)\./u);
      assert.deepEqual((await fs.readdir(root)).sort(), ["both.mjs", "cut", "cut.mjs", "fit", "lost.mjs"]);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test.each(["prepare", "write", "publish"])("keeps earlier writer findings on %s failure", async (phase) => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-writer-"));
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      await fs.writeFile(path.join(root, "own.mjs"), [
        'export { exportSource } from "./exportSource";',
        'export { exportRequest } from "./exportRequest";',
        `const phase = "${phase}";`,
        'function result(step, value) {',
        '  const warnings = [{ domain: "export", kind: "loss", reason: step }];',
        '  return step === phase ? { success: false, value: { step }, errors: [{ reason: "refused" }], warnings }',
        '    : { success: true, value, warnings };',
        '}',
        'export const exportWriter = { format: "points", suffixes: [".json"], admit() {',
        '  return result("admit", { dispose() {}, async prepare() {',
        '    return result("prepare", { report: {}, bytes: 1, dispose() {}, write() {',
        '      return result("write", { files: [{ name: "audit.json", mimeType: "application/json", bytes: Uint8Array.of(0) }] });',
        '    } });',
        '  } });',
        '} };',
      ].join("\n"));
      const output = await runExportCommand(root, ["--module", "own.mjs", "--out", "delivery", "--report", "audit.json"]);
      assert.equal(output.exitCode, 1);
      const failure = JSON.parse(output.line);
      if (phase === "publish") assert.match(failure.errors[0].reason, /audit\.json/u);
      else {
        assert.deepEqual(failure.errors, [{ reason: "refused" }]);
        assert.deepEqual(failure.value, { step: phase });
      }
      assert.deepEqual(failure.warnings?.map(({ reason }: IAutoMovieExportError) => reason),
        phase === "prepare" ? ["admit", "prepare"] : ["admit", "prepare", "write"]);
      await assert.rejects(fs.stat(path.join(root, "delivery")), { code: "ENOENT" });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("writes a format of the production's own beside the common ones", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-writer-"));
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
      await fs.writeFile(path.join(root, "own.mjs"), [
        'export { exportSource } from "./exportSource";',
        'export { exportRequest } from "./exportRequest";',
        'export const exportWriter = { format: "points", suffixes: [".json"], admit(module, options) {',
        '  const generation = module.exportSource.acquire(module.exportRequest);',
        '  const bytes = new TextEncoder().encode(JSON.stringify(generation.models.map((model) => model.id)));',
        '  const plan = {',
        '    report: { strict: options.strict }, bytes: bytes.length, dispose() {},',
        '    write: () => ({ success: true, value: { files: [{ name: "points.json", mimeType: "application/json", bytes }] } }),',
        '  };',
        '  return { success: true, value: { prepare: async () => ({ success: true, value: plan }), dispose: generation.release } };',
        '} };',
      ].join("\n"));
      const args: string[] = ["--module", "own.mjs", "--out"];
      for (const [out, format] of [["chosen", []], ["named", ["--format", "points"]]] as const) {
        const output: IExportCommandOutput = await runExportCommand(root, [...args, out, "--strict", "--report", "audit.json", ...format]);
        assert.equal(output.exitCode, 0, output.line);
        assert.deepEqual(JSON.parse(output.line), { strict: true });
        assert.deepEqual((await fs.readdir(path.join(root, out))).sort(), ["audit.json", "points.json"]);
        assert.equal(await fs.readFile(path.join(root, out, "points.json"), "utf8"), '["box"]');
      }
      assert.equal((await runExportCommand(root, [...args, "common", "--format", "glb"])).exitCode, 0);
      assert.deepEqual(await fs.readdir(path.join(root, "common")), ["scene.glb"]);
      // The seven bytes of ["box"] exceed a limit of six without any report beside them.
      for (const [options, reason] of [
        [["--report", "Points.JSON"], /named "Points\.JSON"/u],
        [["--maximum-bytes", "6"], /exceed the delivery limit/u],
        [["--format", "other"], /points.*glb.*gltf/u],
      ] as const) {
        const refused: IExportCommandOutput = await runExportCommand(root, [...args, "refused", ...options]);
        assert.equal(refused.exitCode, 1);
        assert.match(JSON.parse(refused.line).errors[0].reason, reason);
        await assert.rejects(fs.stat(path.join(root, "refused")), { code: "ENOENT" });
      }
      const empty: IExportCommandOutput = await runExportCommand(root, ["--module", "exportRequest.ts", "--preview"]);
      assert.equal(empty.exitCode, 1);
      assert.match(JSON.parse(empty.line).errors[0].reason, /exportSource/u);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("previews without writing, then publishes the SDK bytes and audit in each container", async (): Promise<void> => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-host-"));
    try {
      await fs.cp(path.join(process.cwd(), "src/internal/test/export"), path.join(root, "source"), { recursive: true });
      const argv: string[] = ["node", "automovie", "export", "--module", "source/index.ts", "--strict"];
      assert.equal(await run([...argv, "--preview"], root, root), 0);
      assert.deepEqual(await fs.readdir(root), ["source"]);
      for (const format of ["gltf", "glb"] as const) {
        const request: IAutoMovieExportModel = { ...exportRequest, target: { ...exportRequest.target, format } };
        const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source: exportSource });
        assert.ok(admitted.success);
        const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admitted.value.prepare();
        assert.ok(plan.success);
        const output: ReturnType<IAutoMovieExportPrepared["write"]> = plan.value.write();
        assert.ok(output.success);
        const destination: string = "장면 " + format;
        const command: string[] = [...argv, "--format", format, "--out", destination, "--report", "audit.json"];
        assert.equal(await run(command, root, root), 0);
        assert.equal(await run(command, root, root), 1);
        const moved: string = path.join(root, "delivered-" + format);
        await fs.rename(path.join(root, destination), moved);
        for (const file of output.value.files)
          assert.deepEqual(await fs.readFile(path.join(moved, file.name)), Buffer.from(file.bytes));
        assert.equal(await fs.readFile(path.join(moved, "audit.json"), "utf8"), JSON.stringify(output.value.report));
      }
      assert.equal(await run([...argv, "--out", "budget", "--maximum-bytes", "1"], root, root), 1);
      await assert.rejects(fs.stat(path.join(root, "budget")), { code: "ENOENT" });
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
