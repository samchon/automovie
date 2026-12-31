import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { packAccessors } from "../../test/ingest/packAccessors";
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
function fixture(extra: readonly packAccessors.IAccessorFixture[] = []): ITakeFixture {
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
  output: packAccessors.IAccessorFixture,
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
  test("keeps cubic tangents and step samples detached from the file, and shares a clock among its tracks", (): void => {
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
    payload.setFloat32(4, 6, true);
    assert.deepEqual(take.tracks[0]!.times, [0, 1]);
    assert.deepEqual(take.tracks.map(({ times }): boolean => times === take.tracks[0]!.times), [true, true, true]);
  });

  test("keeps the order of the clips and gives each its own samples", (): void => {
    const { structure, animation }: ITakeFixture = fixture();
    structure.animations = ["Zulu", "Alpha"].map((name: string): object => ({ ...animation, name }));
    const takes: IAutoMovieClip[] = readGltfTakes(structure, []);
    assert.deepEqual(takes.map(({ id, name }): [string, string | null] => [id, name]), [["clip_0", "Zulu"], ["clip_1", "Alpha"]]);
    takes[0]!.tracks[2]!.values[3] = 0;
    assert.deepEqual(takes[1]!.tracks[2]!.values, [0, 0, 0, 1, 0, 0, 0, 1]);
  });

  test("gives two channels that share an output accessor independent values and one clock", (): void => {
    const { structure, animation }: ITakeFixture = fixture();
    animation.samplers = [
      { input: 0, output: 2, interpolation: "STEP" },
      { input: 0, output: 2, interpolation: "STEP" },
    ];
    animation.channels = [
      { sampler: 0, target: { node: 0, path: "translation" } },
      { sampler: 1, target: { node: 1, path: "translation" } },
    ];
    const take: IAutoMovieClip = readGltfTakes(structure, [])[0]!;
    assert.equal(take.tracks.length, 2);
    assert.equal(take.tracks[0]!.times, take.tracks[1]!.times);
    assert.notEqual(take.tracks[0]!.values, take.tracks[1]!.values);
    take.tracks[0]!.values[0] = 99;
    assert.deepEqual(take.tracks[1]!.values, [0, 0, 0, 1, 0, 0]);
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

  test("keeps the rotation before a key that names none and says so once", (): void => {
    const { structure, payload }: ITakeFixture = fixture();
    // The value of the first cubic key, which is the fourth number of the second element.
    payload.setFloat32(8 + 7 * 4, 0, true);
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    assert.deepEqual(readGltfTakes(structure, findings)[0]!.tracks[0]!.values, CUBIC);
    assert.deepEqual(findings.map(({ path }): string => path), ["animations[0].samplers[0].output key 0"]);
    const later = single({ type: "VEC4", componentType: 5126, values: [0, 1, 0, 0, 0, 0, 0, 0] }, "rotation");
    assert.deepEqual(later.track.values, [0, 1, 0, 0, 0, 1, 0, 0]);
    assert.deepEqual(later.findings.map(({ path }): string => path), ["animations[0].samplers[0].output key 1"]);
  });

  test("reads a clip whose name is no string without one", (): void => {
    const { structure, animation }: ITakeFixture = fixture();
    structure.animations = [{ ...animation, name: 42 }];
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const [take]: IAutoMovieClip[] = readGltfTakes(structure, findings);
    assert.deepEqual([take!.name, take!.tracks.length], [null, 3]);
    assert.deepEqual(findings.map(({ path }): string => path), ["animations[0].name"]);
  });

  /** Each fault with its finding and the number of tracks that are still read. */
  const faults: readonly [string, (fixture: ITakeFixture) => void, RegExp, number][] = [
    ["no sampler", ({ animation }): void => { animation.samplers.length = 0; }, /channels\[0\]\.sampler: The index 0/u, 0],
    ["no channel", ({ animation }): void => { animation.channels.length = 0; }, /channels: The list is empty/u, 0],
    ["an unknown sampler", ({ animation }): void => { animation.channels[0]!.sampler = 99; }, /channels\[0\]\.sampler/u, 2],
    ["an unknown node", ({ animation }): void => { animation.channels[0]!.target.node = 99; }, /channels\[0\]\.target\.node/u, 2],
    ["an unknown property", ({ animation }): void => { animation.channels[0]!.target.path = "color"; }, /target\.path: "color" is not translation/u, 2],
    ["a repeated target", ({ animation }): void => { animation.channels.push(animation.channels[0]!); }, /channels\[3\]: An earlier channel already moves the rotation/u, 3],
    ["a moved matrix", ({ structure }): void => { structure.nodes[0] = { matrix: [] }; }, /channels\[0\]: nodes\[0\] declares a matrix/u, 3],
    ["an unknown clock", ({ animation }): void => { animation.samplers[0]!.input = 99; }, /samplers\[0\]\.input/u, 2],
    ["an unknown output", ({ animation }): void => { animation.samplers[0]!.output = 99; }, /samplers\[0\]\.output/u, 2],
    ["an unknown interpolation", ({ animation }): void => { animation.samplers[2]!.interpolation = "SPLINE"; }, /samplers\[2\]\.interpolation: "SPLINE"/u, 3],
    ["an integer clock", ({ accessors }): void => { accessors[0]!.componentType = 5123; }, /input: Key times must be a float SCALAR accessor/u, 0],
    ["a clock of zeros alone", ({ accessors }): void => { accessors[0] = { type: "SCALAR", componentType: 5126, count: 2 ** 40 }; }, /each later than the one before/u, 0],
    ["a negative first key", ({ payload }): void => { payload.setFloat32(0, -1, true); }, /each later than the one before/u, 0],
    ["a repeated key", ({ payload }): void => { payload.setFloat32(4, 0, true); }, /each later than the one before/u, 0],
    ["another output shape", ({ accessors }): void => { accessors[1]!.type = "VEC3"; }, /output must be a float or normalized 8-bit or 16-bit VEC4 accessor/u, 2],
    ["integers that are not normalized", ({ accessors }): void => { accessors[1]!.componentType = 5122; }, /output must be a float or normalized/u, 2],
    ["integer positions", ({ accessors }): void => { accessors[2] = { ...accessors[2], componentType: 5122, normalized: true }; }, /output must be a float VEC3 accessor/u, 2],
    ["a missing cubic value", ({ accessors }): void => { accessors[1]!.count = 5; }, /holds 5 elements, but 2 rotation keys need 6/u, 2],
    ["weights that fill no whole number of keys", ({ animation, accessors }): void => {
      animation.channels[0]!.target.path = "weights";
      animation.samplers[0]!.interpolation = "STEP";
      accessors[1] = { ...accessors[1], type: "SCALAR", count: 3 };
    }, /holds 3 elements, but 2 weights keys need a stored multiple of 2/u, 2],
    ["weights that miss a morph target", ({ animation, accessors }): void => {
      animation.channels[0]!.target = { node: 1, path: "weights" };
      animation.samplers[0]!.interpolation = "STEP";
      accessors[1] = { ...accessors[1], type: "SCALAR", count: 2 };
    }, /holds 2 elements, but 2 weights keys need 4/u, 2],
  ];
  for (const [title, edit, reason, tracks] of faults)
    test(`names ${title} and keeps the other tracks`, (): void => {
      const made: ITakeFixture = fixture();
      edit(made);
      const findings: IAutoMovieGltfInspection.IFinding[] = [];
      assert.equal(readGltfTakes(made.structure, findings)[0]!.tracks.length, tracks);
      assert.match(`${findings[0]!.path}: ${findings[0]!.reason}`, reason);
    });
});
