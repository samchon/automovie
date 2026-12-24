import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { packAccessors, type IAccessorFixture } from "../../test/ingest/packAccessors";
import { readGltfTakes } from "./readGltfTakes";

const CUBIC: readonly number[] = [
  0, 0, 0, 0,
  0, 0, 0, 1,
  1, 0, 0, 0,
  -1, 0, 0, 0,
  0, 0, 1, 0,
  0, 1, 0, 0,
];

interface ITakeFixture {
  structure: IGltfStructure;
  animation: {
    name: string;
    samplers: { input: number; output: number; interpolation?: string }[];
    channels: { sampler: number; target: { node?: number; path: string } }[];
  };
  accessors: Record<string, unknown>[];
  payload: DataView;
}

/** Two nodes turned and moved by one clock, and accessors beside it. */
function fixture(extra: readonly IAccessorFixture[] = []): ITakeFixture {
  const source: IGltfStructure["source"] = packAccessors([
    { type: "SCALAR", componentType: 5126, values: [0, 1] },
    { type: "VEC4", componentType: 5126, values: CUBIC },
    { type: "VEC3", componentType: 5126, values: [0, 0, 0, 1, 0, 0] },
    { type: "VEC4", componentType: 5126, values: [0, 0, 0, 1, 0, 0, 0, 1] },
    ...extra,
  ]);
  const animation: ITakeFixture["animation"] = {
    name: "Walk",
    samplers: [
      { input: 0, output: 1, interpolation: "CUBICSPLINE" },
      { input: 0, output: 2, interpolation: "STEP" },
      { input: 0, output: 3 },
    ],
    channels: [
      { sampler: 0, target: { node: 0, path: "rotation" } },
      { sampler: 1, target: { node: 0, path: "translation" } },
      { sampler: 2, target: { node: 1, path: "rotation" } },
    ],
  };
  const bytes: Uint8Array = source.payloads[0]!;
  return {
    structure: {
      format: "gltf",
      document: {},
      nodes: [{ children: [1] }, { mesh: 0 }],
      meshes: [{ primitives: [{ attributes: {}, targets: [{}, {}] }] }],
      skins: [],
      animations: [animation],
      parentByIndex: [undefined, 0],
      extensions: [],
      resources: [],
      source,
    },
    animation,
    accessors: source.accessors as Record<string, unknown>[],
    payload: new DataView(bytes.buffer),
  };
}

/** The only track of a clip that moves node 1 by one extra output. */
function single(
  output: IAccessorFixture,
  path: string,
  interpolation?: string,
): { track: IAutoMovieTrack; findings: IAutoMovieGltfInspection.IFinding[] } {
  const { structure, animation }: ITakeFixture = fixture([output]);
  animation.samplers = [{ input: 0, output: 4, ...(interpolation === undefined ? {} : { interpolation }) }];
  animation.channels = [{ sampler: 0, target: { node: 1, path } }];
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  return { track: readGltfTakes(structure, findings)[0]!.tracks[0]!, findings };
}

describe("readGltfTakes", (): void => {
  test("keeps cubic tangents, step samples and shared clocks detached", (): void => {
    const { structure, payload }: ITakeFixture = fixture();
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const take: IAutoMovieClip = readGltfTakes(structure, findings)[0]!;
    assert.deepEqual([take.id, take.name, take.duration, take.loop], ["clip_0", "Walk", 1, "none"]);
    assert.deepEqual(take.tracks, [
      { channel: { kind: "node", node: "node_0", path: "rotation" }, times: [0, 1], values: CUBIC, interpolation: "cubicspline" },
      { channel: { kind: "node", node: "node_0", path: "translation" }, times: [0, 1], values: [0, 0, 0, 1, 0, 0], interpolation: "step" },
      { channel: { kind: "node", node: "node_1", path: "rotation" }, times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1], interpolation: "linear" },
    ]);
    assert.deepEqual(findings, []);
    take.tracks[0]!.times[0] = 8;
    payload.setFloat32(4, 6, true);
    assert.deepEqual(take.tracks[1]!.times, [0, 1]);
    assert.deepEqual(take.tracks[2]!.times, [0, 1]);
  });

  test("keeps the order of the clips and gives each its own samples", (): void => {
    const { structure, animation }: ITakeFixture = fixture();
    structure.animations = ["Zulu", "Alpha"].map((name: string): object => ({ ...animation, name }));
    const takes: IAutoMovieClip[] = readGltfTakes(structure, []);
    assert.deepEqual(takes.map(({ id, name }): [string, string | null] => [id, name]), [["clip_0", "Zulu"], ["clip_1", "Alpha"]]);
    takes[0]!.tracks[2]!.values[3] = 0;
    assert.deepEqual(takes[1]!.tracks[2]!.values, [0, 0, 0, 1, 0, 0, 0, 1]);
  });

  test("reads rotations and weights from normalized integers", (): void => {
    const half: number = Math.SQRT1_2;
    const { track, findings } = single(
      { type: "VEC4", componentType: 5122, normalized: true, values: [0, 0, 0, 32767, 0, Math.round(half * 32767), 0, Math.round(half * 32767)] },
      "rotation",
    );
    for (const [place, value] of [0, 0, 0, 1, 0, half, 0, half].entries())
      assert.ok(Math.abs(track.values[place]! - value) <= 2 ** -14);
    assert.deepEqual(findings, []);
    assert.deepEqual(
      single({ type: "SCALAR", componentType: 5121, normalized: true, values: [0, 255, 51, 0] }, "weights").track.values,
      [0, 1, 0.2, 0],
    );
  });

  test("keeps the weights of a node whose mesh was left out", (): void => {
    const { structure, animation }: ITakeFixture = fixture([
      { type: "SCALAR", componentType: 5126, values: [0, 1, 0.5, 0.25] },
    ]);
    animation.samplers = [{ input: 0, output: 4 }];
    animation.channels = [{ sampler: 0, target: { node: 0, path: "weights" } }];
    assert.deepEqual(readGltfTakes(structure, [])[0]!.tracks[0]!.values, [0, 1, 0.5, 0.25]);
  });

  test("reads a sparse track whose other keys rest on zero", (): void => {
    const { structure, animation, accessors }: ITakeFixture = fixture([
      { type: "SCALAR", componentType: 5121, values: [1] },
      { type: "VEC3", componentType: 5126, values: [4, 5, 6] },
    ]);
    accessors.push({
      type: "VEC3",
      componentType: 5126,
      count: 2,
      sparse: { count: 1, indices: { bufferView: 4, componentType: 5121 }, values: { bufferView: 5 } },
    });
    animation.samplers = [{ input: 0, output: 6 }];
    animation.channels = [{ sampler: 0, target: { node: 0, path: "translation" } }];
    assert.deepEqual(readGltfTakes(structure, [])[0]!.tracks[0]!.values, [0, 0, 0, 4, 5, 6]);
  });

  test("divides a plain rotation key by its length, leaves a cubic one and names the worst", (): void => {
    const plain = single({ type: "VEC4", componentType: 5126, values: [0, 0, 0, 0.75, 0, 0.5, 0, 0] }, "rotation");
    assert.deepEqual(plain.track.values, [0, 0, 0, 1, 0, 1, 0, 0]);
    assert.deepEqual(plain.findings, [
      { path: "animations[0].samplers[0].output key 1", reason: "The quaternion has the length 0.5." },
    ]);
    const values: number[] = CUBIC.map((value: number): number => value / 2);
    const cubic = single({ type: "VEC4", componentType: 5126, values }, "rotation", "CUBICSPLINE");
    assert.deepEqual(cubic.track.values, values);
    assert.equal(cubic.findings.length, 1);
  });

  test("leaves out a channel that moves no node property", (): void => {
    const { structure, animation }: ITakeFixture = fixture();
    animation.channels[0]!.target.path = "pointer";
    delete animation.channels[1]!.target.node;
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.equal(readGltfTakes(structure, findings)[0]!.tracks.length, 1);
    assert.deepEqual(findings.map(({ path }): string => path), ["animations[0].channels[0].target", "animations[0].channels[1].target"]);
  });

  const refusals: readonly [string, (fixture: ITakeFixture) => void, RegExp][] = [
    ["no sampler", ({ animation }): void => { animation.samplers.length = 0; }, /needs at least one sampler and channel/u],
    ["no channel", ({ animation }): void => { animation.channels.length = 0; }, /needs at least one sampler and channel/u],
    ["an unknown sampler", ({ animation }): void => { animation.channels[0]!.sampler = 99; }, /channels\[0\]\.sampler/u],
    ["an unknown node", ({ animation }): void => { animation.channels[0]!.target.node = 99; }, /channels\[0\]\.target\.node/u],
    ["an unknown property", ({ animation }): void => { animation.channels[0]!.target.path = "color"; }, /target\.path must be translation, rotation, scale, or weights/u],
    ["a repeated target", ({ animation }): void => { animation.channels.push(animation.channels[0]!); }, /duplicates the rotation channel/u],
    ["a moved matrix", ({ structure }): void => { structure.nodes[0] = { matrix: [] }; }, /moves nodes\[0\], which declares a matrix/u],
    ["an unknown clock", ({ animation }): void => { animation.samplers[0]!.input = 99; }, /samplers\[0\]\.input/u],
    ["an unknown output", ({ animation }): void => { animation.samplers[0]!.output = 99; }, /samplers\[0\]\.output/u],
    ["an unknown interpolation", ({ animation }): void => { animation.samplers[0]!.interpolation = "SPLINE"; }, /interpolation must be LINEAR, STEP, or CUBICSPLINE/u],
    ["an integer clock", ({ accessors }): void => { accessors[0]!.componentType = 5123; }, /input must be a float SCALAR accessor/u],
    ["a clock of zeros alone", ({ accessors }): void => { accessors[0] = { type: "SCALAR", componentType: 5126, count: 2 ** 40 }; }, /strictly increasing/u],
    ["a negative first key", ({ payload }): void => { payload.setFloat32(0, -1, true); }, /non-negative and strictly increasing/u],
    ["a repeated key", ({ payload }): void => { payload.setFloat32(4, 0, true); }, /non-negative and strictly increasing/u],
    ["another output shape", ({ accessors }): void => { accessors[1]!.type = "VEC3"; }, /output must be a float or normalized 8-bit or 16-bit VEC4 accessor/u],
    ["integers that are not normalized", ({ accessors }): void => { accessors[1]!.componentType = 5122; }, /output must be a float or normalized/u],
    ["integer positions", ({ accessors }): void => { accessors[2] = { ...accessors[2], componentType: 5122, normalized: true }; }, /output must be a float VEC3 accessor/u],
    ["a missing cubic value", ({ accessors }): void => { accessors[1]!.count = 5; }, /holds 5 elements, but 2 rotation keys need 6/u],
    ["weights that fill no whole number of keys", ({ animation, accessors }): void => {
      animation.channels[0]!.target.path = "weights";
      animation.samplers[0]!.interpolation = "STEP";
      accessors[1] = { ...accessors[1], type: "SCALAR", count: 3 };
    }, /holds 3 elements, but 2 weights keys need a stored multiple of 2/u],
    ["weights that miss a morph target", ({ animation, accessors }): void => {
      animation.channels[0]!.target = { node: 1, path: "weights" };
      animation.samplers[0]!.interpolation = "STEP";
      accessors[1] = { ...accessors[1], type: "SCALAR", count: 2 };
    }, /holds 2 elements, but 2 weights keys need 4/u],
    ["a zero rotation key", ({ payload }): void => { payload.setFloat32(8 + 7 * 4, 0, true); }, /output key 0 has the length 0/u],
    ["a name that is no string", ({ structure, animation }): void => { structure.animations = [{ ...animation, name: 42 }]; }, /animations\[0\]\.name must be a string/u],
  ];
  for (const [title, edit, reason] of refusals)
    test(`refuses ${title}`, (): void => {
      const made: ITakeFixture = fixture();
      edit(made);
      assert.throws((): unknown => readGltfTakes(made.structure, []), reason);
    });
});
