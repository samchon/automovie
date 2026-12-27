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
