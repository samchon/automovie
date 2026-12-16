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
  IAutoMovieResult,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { run } from "../../executable/run";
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

  test.each(["preview", "sidecar", "aggregate", "write"] as const)(
    "reports one refusal including cleanup for %s",
    async (phase: "preview" | "sidecar" | "aggregate" | "write"): Promise<void> => {
      const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-cleanup-"));
      try {
        await fs.cp(path.join(process.cwd(), "src/internal/test/export"), root, { recursive: true });
        await fs.writeFile(path.join(root, "release.mjs"), [
          'import { exportSource as base } from "./exportSource";',
          'export { exportRequest } from "./exportRequest";',
          'export const exportSource = { acquire(request) {',
          '  return { ...base.acquire(request), release() { throw new Error("release refused"); } };',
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
        await assert.rejects(fs.stat(path.join(root, "delivery")), { code: "ENOENT" });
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
        'import { exportRequest as base } from "./exportRequest";',
        'export const exportRequest = { ...base, target: { ...base.target, recipient: "Cinéma" } };',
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
