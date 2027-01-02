import assert from "node:assert/strict";
import type {
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportProduction,
  IAutoMovieExportSource,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { readAccessor } from "../../gltf/accessor/readAccessor";
import type { IAccessorSource } from "../../gltf/accessor/IAccessorSource";
import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import type { IPlaybackTimeline } from "../../test/export/IPlaybackTimeline";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";
import { createShotGeneration } from "../../test/export/createShotGeneration";
import { readProductionShots } from "../../test/export/readProductionShots";
import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfPrimitive } from "./IGltfPrimitive";

interface IFilmDocument {
  readonly scenes: readonly Readonly<Record<"nodes", number[]>>[];
  readonly nodes: readonly IGltfNode[];
  readonly meshes: readonly Readonly<Record<"primitives", IGltfPrimitive[]>>[];
  readonly animations: readonly IGltfAnimation[];
  readonly accessors: IAccessorSource["accessors"];
  readonly bufferViews: IAccessorSource["bufferViews"];
  readonly extensionsRequired: readonly string[];
}

const EXTENSIONS: string[] = ["KHR_node_visibility", "KHR_animation_pointer"];

/** Three shots of 48 frames at 24 per second. The second dissolves in over frames 12 to 23. */
const SPANS: readonly (readonly [start: number, end: number])[] = [[0, 24], [12, 36], [36, 48]];

const request: IAutoMovieExportProduction = {
  type: "production", production: "film", revision: "rev",
  evaluation: { type: "range", start: 0, end: 48 },
  target: { format: "glb", recipient: "reader", extensions: EXTENSIONS, influences: 4 },
  required: ["timing", "camera", "geometry"], budgets: [],
  allow: [
    { feature: "geometry", loss: "approximated", source: null },
    { feature: "animation", loss: "approximated", source: null },
    { feature: "timing", loss: "approximated", source: null },
  ],
  limits: { outputBytes: 100000, captureBytes: 4096, samples: 8 },
};

async function deliver(options: IAutoMovieExportProduction): Promise<{
  files: readonly IAutoMovieExportFile[];
  told: (readonly [string, string])[];
}> {
  const slide: IAutoMovieExportSource.IClip = {
    id: "slide", duration: 1,
    channels: [{
      source: ["scene", "stage", "placement", "prop"], path: "translation",
      interpolation: "LINEAR", times: [0, 1],
    }],
    sample: (time: number): number[][] => [[time, 0, 0]],
  };
  const generation: IAutoMovieExportSource.IGeneration = {
    ...createShotGeneration(createExportModel(), [slide], 0, [{}, {}]),
    production: {
      id: "film", frames: 48, frameRate: { numerator: 24, denominator: 1 },
      segments: SPANS.map(([start, end], index): IAutoMovieExportSource.ISegment => ({
        start, end, scene: "stage",
        binding: {
          shot: `shot ${index}`, origin: start, camera: "eye", aspectRatio: 2,
          topology: "constant", clip: index === 1 ? "slide" : null,
        },
      })),
    },
  };
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: options,
    source: { acquire: (): IAutoMovieExportSource.IGeneration => generation },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success, JSON.stringify(written));
  const { files } = written.value;
  assert.equal(files.reduce((sum, { bytes }): number => sum + bytes.length, 0), plan.value.bytes);
  return {
    files,
    told: [admitted, plan, written].flatMap((result) => (result.warnings ?? []).map(
      ({ kind, path }: IAutoMovieExportError): readonly [string, string] => [kind, path])),
  };
}

function timeline(files: readonly IAutoMovieExportFile[]): IPlaybackTimeline {
  return JSON.parse(new TextDecoder().decode(files.at(-1)!.bytes));
}

test.each(["glb", "gltf"] as const)("stops a failed %s capture before the joined visibility streams exceed capacity", async (
  format: "glb" | "gltf",
): Promise<void> => {
  // A camera alone needs no static BIN streams. The first shot is a single
  // frame, so its pose is a snapshot. Only the join needs a visibility clock.
  for (const fault of ["revision", "throw", "none", "revision"] as const) {
    const calls: string[] = [];
    const clip: IAutoMovieExportSource.IClip = {
      id: "pose", duration: 1,
      channels: [{
        source: ["scene", "stage", "camera", "eye"], path: "translation",
        interpolation: "LINEAR", times: [0, 1],
      }],
      sample(time, side): number[][] | IAutoMovieExportError {
        calls.push(time + side);
        if (fault === "throw") throw new Error("camera read failed");
        if (fault === "revision") return {
          domain: "export", severity: "error", kind: "revision", path: "fixture.camera",
          value: time, expected: "acquired revision", reason: "camera replaced", fix: "acquire again",
        };
        return [[0, 0, 2]];
      },
    };
    const generation = createShotGeneration(createExportModel(), [clip], 0, [{ clip: "pose" }, {}]);
    const admitted = AutoMovieExport.admit({
      request: {
        ...request, files: "single", required: ["timing", "camera"],
        evaluation: { type: "range", start: 0, end: 5 },
        target: { ...request.target, format },
        limits: { ...request.limits, outputBytes: 1 },
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        ...generation, models: [], scenes: [{ ...generation.scenes[0]!, nodes: [] }],
        release(): void { calls.push("release"); },
      }) },
    });
    assert.ok(admitted.success, JSON.stringify(admitted));
    const report = structuredClone(admitted.value.report);
    const plan = await admitted.value.prepare();
    assert.ok(!plan.success);
    assert.deepEqual(calls, ["0at", "release"]);
    assert.deepEqual(plan.value, report);
    assert.notEqual(plan.value, admitted.value.report);
    assert.deepEqual(plan.errors.map(({ kind, path, reason }) => [kind, path, reason]), [
      fault === "revision" ? ["revision", "fixture.camera", "camera replaced"]
        : fault === "throw" ? ["binding", "delivery", "camera read failed"]
          : ["capacity", "limits.outputBytes", "The streams of the shots exceed output capacity."],
    ]);
    admitted.value.dispose();
    assert.deepEqual(calls, ["0at", "release"]);
  }
});

describe.each(["glb", "gltf"] as const)("packed shot clocks in %s", (format: "glb" | "gltf"): void => {
  test.each([8, 16])("shares one encoded input across %i near-equal clocks and keeps the next float distinct", async (count: number): Promise<void> => {
    // At 0.5 the binary32 spacing is 2^-24. Every offset below 2^-25
    // rounds to 0.5, but the final channel advances one full spacing.
    const turns = Array.from({ length: count }, (_, i) => 0.5 + i * 2 ** -31);
    turns.push(0.5 + 2 ** -24);
    const seen: number[] = [];
    const clip: IAutoMovieExportSource.IClip = {
      id: "clocks", duration: 1, breaks: [],
      channels: turns.map((time, i): IAutoMovieExportSource.IChannel => ({
        source: ["scene", "stage", "placement", "prop-" + i], path: "translation",
        interpolation: "LINEAR", times: [0, time, 1],
      })),
      sample(t: number): number[][] {
        seen.push(t);
        return turns.map((_, i) => [i, t, 0]);
      },
    };
    const source = createShotGeneration(createExportModel(), [clip], 0, [{ clip: "clocks" }, {}]);
    const scene = source.scenes[0]!;
    const generation: IAutoMovieExportSource.IGeneration = {
      ...source,
      scenes: [{ ...scene, nodes: turns.map((_, i) => ({ ...scene.nodes[0]!, id: "prop-" + i })) }],
      production: {
        id: "film", frames: 25, frameRate: { numerator: 24, denominator: 1 },
        segments: [{ ...source.production!.segments[0]!, end: 25 }],
      },
    };
    const result = await AutoMovieExport.write({
      request: {
        ...request, target: { ...request.target, format },
        evaluation: { type: "range", start: 0, end: 25 },
        limits: { ...request.limits, samples: count + 3 },
      },
      source: { acquire: () => generation },
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(seen, [0, ...turns, 1]);
    const files = result.value.files;
    const main = files.find(({ name }) => name.endsWith("." + format))!;
    const parsed = readGltfContainer(main.bytes, []);
    const bytes = parsed.bin ?? files.find(({ name }) => name.endsWith(".bin"))!.bytes;
    const doc = parsed.json as IFilmDocument;
    const animation = doc.animations[0]!;
    assert.equal(animation.channels.length, count + 1);
    const inputs = new Set<number>();
    const outputs = new Set<number>();
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    function offset(index: number): number {
      const accessor = doc.accessors[index] as { bufferView: number; count: number; byteOffset?: number };
      const view = doc.bufferViews[accessor.bufferView] as { byteOffset?: number };
      assert.equal(accessor.count, 3);
      return (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    }
    for (const { sampler } of animation.channels) {
      const { input, output } = animation.samplers[sampler]!;
      const index: number = data.getFloat32(offset(output), true);
      assert.equal(outputs.has(index), false);
      outputs.add(index);
      inputs.add(input);
      const start: number = offset(input);
      assert.deepEqual([0, 4, 8].map((delta) => data.getFloat32(start + delta, true)),
        [0, index === count ? 0.5 + 2 ** -24 : 0.5, 1]);
    }
    assert.deepEqual([...outputs].sort((a, b) => a - b), turns.map((_, i) => i));
    assert.equal(inputs.size, 2);
  });
});

describe.each(["glb", "gltf"] as const)("joined clock in %s", (format: "glb" | "gltf"): void => {
  describe.each(["LINEAR", "sampled", "STEP", "CUBICSPLINE"] as const)("%s mandatory keys", (
    interpolation: "LINEAR" | "sampled" | "STEP" | "CUBICSPLINE",
  ): void => {
    // At 1.5 s the spacing is 2^-23. Half a spacing rounds to the even
    // significand of 1.5. At 0.5 s the spacing is only 2^-24.
    test.each([2 ** -23, 2 ** -24, 2 ** -26])("keeps the rightmost value and measures the recipient at gap %d", async (gap: number): Promise<void> => {
      const right: number = 0.5 + gap;
      const reads: number[] = [];
      const limits: string[] = [];
      const derivatives: string[] = [];
      // The cubic is a straight ramp with flat neighbours. Its two inner
      // tangents disappear on a merge, leaving zero rates on both sides.
      const rate = 5 / gap;
      let releases: number = 0;
      const clip: IAutoMovieExportSource.IClip = {
        id: "slide", duration: 1, breaks: interpolation === "STEP" ? [right] : [],
        channels: [{
          source: ["scene", "stage", "placement", "prop"], path: "translation",
          interpolation, times: [0, 0.5, right, 1],
          ...(interpolation === "CUBICSPLINE" && {
            derivative(time: number, side: "before" | "after"): number[] {
              derivatives.push(time + side);
              const rising = (time === 0.5 && side === "after") || (time === right && side === "before");
              return [rising ? rate : 0, 0, 0];
            },
          }),
        }],
        sample(time, side): number[][] {
          if (interpolation === "STEP" && side !== "at") {
            limits.push(time + side);
            return [[side === "before" ? 2 : 7, 0, 0]];
          }
          assert.equal(side, "at");
          reads.push(time);
          if (interpolation === "STEP") return [[time < right ? 2 : 7, 0, 0]];
          const x: number = time <= 0.5 ? 2 : time >= right ? 7 : 2 + 5 * (time - 0.5) / gap;
          return [[x, 0, 0]];
        },
      };
      const source = createShotGeneration(createExportModel(), [clip], 0, [{}, { clip: "slide" }]);
      const generation: IAutoMovieExportSource.IGeneration = {
        ...source,
        production: {
          id: "film", frames: 49, frameRate: { numerator: 24, denominator: 1 },
          segments: source.production!.segments.map(({ binding }, i) => ({
            start: i === 0 ? 0 : 24, end: i === 0 ? 24 : 49, scene: "stage",
            binding: { ...binding!, origin: i === 0 ? 0 : 24 },
          })),
        },
        release(): void { ++releases; },
      };
      const result = await AutoMovieExport.write({
        request: {
          ...request, files: "single", target: { ...request.target, format },
          evaluation: { type: "range", start: 0, end: 49 },
          allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
          budgets: [{ feature: "animation", metric: "position-m", maximum: 1e-6, coverage: "sampled" }],
          limits: { ...request.limits, samples: 13 },
        },
        source: { acquire: () => generation },
      });
      assert.equal(releases, 1);
      assert.ok(result.success, JSON.stringify(result));
      const expected: number[] = [0, 0.5, right, 1];
      if (interpolation === "sampled")
        for (const [a, b] of [[0, 0.5], [0.5, right], [right, 1]] as const) {
          // No interior checks on a pair already collapsed on the local clock.
          if (a === 0.5 && gap === 2 ** -26) continue;
          for (const k of [1, 2, 3]) expected.push(a + k * (b - a) / 4);
        }
      assert.deepEqual(reads, expected);
      assert.deepEqual(limits, interpolation === "STEP" ? [right + "before", right + "after"] : []);
      assert.deepEqual(derivatives, interpolation === "CUBICSPLINE"
        ? ["0after", "0.5before", "0.5after", right + "before", right + "after", "1before"] : []);
      const files = result.value.files;
      await checkGltfFiles(files);
      const parsed = readGltfContainer(files[0]!.bytes, []);
      const doc = parsed.json as IFilmDocument;
      const bytes = parsed.bin ?? files.find(({ name }) => name.endsWith(".bin"))!.bytes;
      const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      function floats(index: number, width: number): number[] {
        const accessor = doc.accessors[index] as { bufferView: number; count: number; componentType: number; byteOffset?: number };
        const view = doc.bufferViews[accessor.bufferView] as { byteOffset?: number };
        const offset: number = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
        assert.equal(accessor.componentType, 5126);
        return Array.from({ length: accessor.count * width }, (_, i) => data.getFloat32(offset + i * 4, true));
      }
      const animation = doc.animations[0]!;
      const channel = animation.channels.find(({ target }) => "node" in target && target.path === "translation")!;
      const sampler = animation.samplers[channel.sampler]!;
      const distinct: boolean = gap === 2 ** -23;
      assert.equal(sampler.interpolation, interpolation === "sampled" ? "LINEAR" : interpolation);
      assert.deepEqual(floats(sampler.input, 1), distinct ? [1, 1.5, 1.5 + gap, 2] : [1, 1.5, 2]);
      const vectors = floats(sampler.output, 3);
      if (interpolation === "CUBICSPLINE") {
        const triples = distinct
          ? [0, 2, 0, 0, 2, rate, rate, 7, 0, 0, 7, 0]
          : [0, 2, 0, 0, 7, 0, 0, 7, 0];
        assert.deepEqual(vectors, triples.flatMap((x) => [x, 0, 0]));
      } else {
        assert.deepEqual(vectors, (distinct ? [2, 2, 7, 7] : [2, 7, 7]).flatMap((x) => [x, 0, 0]));
      }
      const losses = result.value.report.outcomes.filter(({ feature, status, evidence }) =>
        feature === "timing" && status === "approximated" &&
        evidence.some((item) => item.type === "unknown" && item.reason.includes("collided")));
      assert.deepEqual(losses.map(({ source }) => source.slice(0, 2)), distinct ? [] : [["shot", "24"]]);
      // At the observed left key the source is at x=2. After a merge the
      // recipient reads x=7 there. Neither curve ever leaves [2, 7].
      const motion = result.value.report.outcomes.find(({ feature, source }) =>
        feature === "animation" && source[1] === "24" && source.at(-1) === "translation");
      assert.ok(motion);
      if (!distinct) assert.notEqual(motion.status, "preserved");
      const error = motion.evidence.find((item) => item.metric === "position-m");
      assert.ok(error?.type === "measured");
      assert.equal(error.maximum, distinct ? 0 : 5);
      const recipient = vectors[interpolation === "CUBICSPLINE" ? 12 : 3]!;
      assert.equal(error.maximum, Math.abs(recipient - 2));
      const violations = (result.warnings ?? []).filter((item) =>
        item.kind === "loss" && item.path === JSON.stringify(motion.source) &&
        item.reason === "The delivery does not establish the required error bound.");
      assert.deepEqual(violations.map(({ value }) => value), distinct ? [] : [5]);
      if (!distinct) {
        const witness = error.witness.indexOf("local-second");
        assert.ok(witness >= 0);
        assert.equal(error.witness[witness + 1], "0.5");
      }
      const timing = result.value.report.outcomes.find((item) =>
        item.feature === "timing" && item.source.length === 1 && item.source[0] === "film");
      const drift = timing?.evidence.find((item) => item.metric === "time-s");
      assert.ok(drift?.type === "measured");
      assert.equal(drift.maximum, distinct ? 0 : gap);
      if (!distinct) assert.deepEqual(drift.witness, ["second", String(1.5 + gap)]);
    });
  });
});

describe("a film with a dissolve", (): void => {
  test("gives each shot its full interval in a file of its own and loses nothing", async (): Promise<void> => {
    const { files, told } = await deliver(request);
    assert.deepEqual(told, []);
    assert.deepEqual(files.map(({ name }): string => name),
      ["shot-0/scene.glb", "shot-12/scene.glb", "shot-36/scene.glb", "timeline.json"]);
    const [{ shots }] = await readProductionShots(files);
    assert.deepEqual(shots.map(({ start, end, offset }) => [start, end, offset]), [[0, 24, 0], [12, 36, 12], [36, 48, 36]]);
  });

  test("shows one shot at a time in a single file and names the lost transition", async (): Promise<void> => {
    const { files, told } = await deliver({ ...request, files: "single" });
    assert.deepEqual(told, [["loss", JSON.stringify(["shot", "12", "transition"])]]);
    assert.deepEqual(files.map(({ name }): string => name), ["scene.glb", "timeline.json"]);
    const parsed: IParsedContainer = readGltfContainer(files[0]!.bytes, []);
    const json: IFilmDocument = parsed.json as IFilmDocument;
    const read = (index: number): number[] =>
      Array.from(readAccessor({ accessors: json.accessors, bufferViews: json.bufferViews, payloads: [parsed.bin!] }, index));
    assert.deepEqual([...json.extensionsRequired].sort(), [...EXTENSIONS].sort());

    // Every shot hangs from a node of its own, and only the first one is visible at rest.
    const holders: number[] = json.scenes[0]!.nodes;
    assert.deepEqual(holders.map((index) => [json.nodes[index]!.name, json.nodes[index]!.extensions?.KHR_node_visibility?.visible]),
      [["shot 0", true], ["shot 12", false], ["shot 36", false]]);
    assert.equal(new Set(json.nodes.map(({ name }) => name)).size, json.nodes.length);

    // The model that the three shots share is stored once.
    const positions = json.meshes.map(({ primitives }) =>
      (json.accessors[primitives[0]!.attributes.POSITION!] as Record<"bufferView", number>).bufferView);
    assert.equal(positions.length, 3);
    assert.equal(new Set(positions).size, 1);

    // One animation. The slide begins with its shot, at half a second.
    assert.equal(json.animations.length, 1);
    const [film] = json.animations;
    const channels = film!.channels.map(({ sampler, target }) => {
      const { input, output, interpolation } = film!.samplers[sampler]!;
      return {
        target: "node" in target ? json.nodes[target.node]!.name : target.extensions.KHR_animation_pointer.pointer,
        keys: read(input), values: read(output), interpolation,
      };
    });
    const last: number = 23 / 24;
    assert.deepEqual(channels, [
      { target: "prop #2", keys: [0.5, Math.fround(0.5 + last)], values: [0, 0, 0, Math.fround(last), 0, 0], interpolation: "LINEAR" },
      { target: `/nodes/${holders[0]}/extensions/KHR_node_visibility/visible`, keys: [0, 0.75], values: [1, 0], interpolation: "STEP" },
      { target: `/nodes/${holders[1]}/extensions/KHR_node_visibility/visible`, keys: [0, 0.75, 1.5], values: [0, 1, 0], interpolation: "STEP" },
      { target: `/nodes/${holders[2]}/extensions/KHR_node_visibility/visible`, keys: [0, 1.5], values: [0, 1], interpolation: "STEP" },
    ]);

    // The manifest names a camera node of the one file for each shot.
    for (const { asset, camera } of timeline(files).shots) {
      assert.equal(asset, "scene.glb");
      assert.notEqual(json.nodes[Number(camera.slice("/nodes/".length))]!.camera, undefined);
    }
  });

  test("writes a file per shot for a recipient that cannot hide a node", async (): Promise<void> => {
    const { files, told } = await deliver({
      ...request, files: "single", target: { ...request.target, extensions: ["KHR_animation_pointer"] },
    });
    assert.deepEqual(told, [["policy", "files"]]);
    assert.equal(files.length, 4);
  });

  test("merges colliding float32 key times to the right-side value without perturbing times and reports the lost key", async (): Promise<void> => {
    // Shot 0 covers frames [0, 24000) (1000 s at 24 fps). Shot 1 starts at 1000 s and has
    // two keys at local 0 s and 1e-6 s: both round to float32 1000 (ULP at 1000 is 2^-14 ≈ 6.1e-5).
    const colliding: IAutoMovieExportSource.IClip = {
      id: "jump",
      duration: 1,
      channels: [{
        source: ["scene", "stage", "placement", "prop"],
        path: "translation",
        interpolation: "STEP",
        times: [0, 1e-6, 1],
      }],
      sample: (time: number): number[][] =>
        time === 0 ? [[0, 0, 0]] : time < 0.5 ? [[5, 0, 0]] : [[9, 0, 0]],
    };
    const generation: IAutoMovieExportSource.IGeneration = {
      ...createShotGeneration(createExportModel(), [colliding], 0, [{}, {}]),
      production: {
        id: "film",
        frames: 24_024,
        frameRate: { numerator: 24, denominator: 1 },
        segments: [
          {
            start: 0, end: 24_000, scene: "stage",
            binding: {
              shot: "shot 0", origin: 0, camera: "eye", aspectRatio: 2,
              topology: "constant", clip: null,
            },
          },
          {
            start: 24_000, end: 24_024, scene: "stage",
            binding: {
              shot: "shot 1", origin: 24_000, camera: "eye", aspectRatio: 2,
              topology: "constant", clip: "jump",
            },
          },
        ],
      },
    };
    const options: IAutoMovieExportProduction = {
      ...request,
      files: "single",
      evaluation: { type: "range", start: 0, end: 24_024 },
      limits: { outputBytes: 100_000, captureBytes: 4096, samples: 16 },
    };
    const admitted = AutoMovieExport.admit({
      request: options,
      source: { acquire: (): IAutoMovieExportSource.IGeneration => generation },
    });
    assert.ok(admitted.success, JSON.stringify(admitted));
    const plan = await admitted.value.prepare();
    assert.ok(plan.success, JSON.stringify(plan));
    const written = plan.value.write();
    assert.ok(written.success, JSON.stringify(written));
    await checkGltfFiles(written.value.files);

    const parsed: IParsedContainer = readGltfContainer(written.value.files[0]!.bytes, []);
    const json: IFilmDocument = parsed.json as IFilmDocument;
    const read = (index: number): number[] =>
      Array.from(readAccessor({ accessors: json.accessors, bufferViews: json.bufferViews, payloads: [parsed.bin!] }, index));
    const [film] = json.animations;
    assert.ok(film !== undefined);
    const moveChannel = film.channels.find(({ target }): boolean => "node" in target && target.path === "translation");
    assert.ok(moveChannel !== undefined);
    const sampler = film.samplers[moveChannel.sampler]!;
    const keys: number[] = read(sampler.input);
    const values: number[] = read(sampler.output);
    // Keys at 1000 and 1000 + 1e-6 collide at exact float32 1000 (zero 1-ULP perturbation),
    // and the jump gives its right-side value [5, 0, 0] to key 0.
    assert.deepEqual(keys, [1000, Math.fround(1000 + 23 / 24)]);
    assert.deepEqual(values, [5, 0, 0, 9, 0, 0]);

    // The lost key is reported in outcomes at the channel's source path.
    const lost = written.value.report.outcomes.find(
      ({ source, feature, status, evidence }): boolean =>
        feature === "timing" &&
        status === "approximated" &&
        source[0] === "shot" &&
        source[1] === "24000" &&
        evidence.some((item): boolean => item.type === "unknown" && item.reason.includes("collided")),
    );
    assert.ok(lost !== undefined, JSON.stringify(written.value.report.outcomes));
  });
});
