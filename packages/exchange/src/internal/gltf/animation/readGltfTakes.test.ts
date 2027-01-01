import type { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { AutoMovieIngestMotion } from "../../../motion/AutoMovieIngestMotion";
import { encodeGlbFixture } from "../../test/ingest/encodeGlbFixture";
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

test("keeps an inexact matrix finding without exposing the inspection matrix on motion nodes", (): void => {
  const bytes = new TextEncoder().encode(JSON.stringify({
    asset: { version: "2.0" },
    nodes: [
      { name: "sheared", matrix: [1, 0, 0, 0, 0.5, 1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1], children: [1] },
      { name: "child", translation: [1, 0, 0] },
    ],
  }));
  const motion = AutoMovieIngestMotion.readGltf(bytes);
  assert.deepEqual(motion.reading.findings.map(({ path }) => path), ["animations", "nodes[0].matrix"]);
  assert.deepEqual(motion.takes, []);
  assert.deepEqual(motion.nodes.map(({ id, name, parent, transform }) => [id, name, parent, transform.translation]), [
    ["node_0", "sheared", null, { x: 2, y: 3, z: 4 }],
    ["node_1", "child", "node_0", { x: 1, y: 0, z: 0 }],
  ]);
  assert.ok(motion.nodes.every((node) => !Object.hasOwn(node, "matrix")));
});

test("preserves sparse clock fault locations across samplers, takes, repair and undo", (): void => {
  function file(takes: number, index: number): Uint8Array {
    // The implicit first key is zero. The only sparse entry sets key 1 to one second.
    const bin = new Uint8Array(32);
    bin[0] = index;
    const view = new DataView(bin.buffer);
    view.setFloat32(4, 1, true);
    view.setFloat32(20, 3, true);
    return encodeGlbFixture(JSON.stringify({
      asset: { version: "2.0" }, nodes: [{ name: "root", children: [1] }, { name: "tip" }],
      buffers: [{ byteLength: 32 }],
      bufferViews: [
        { buffer: 0, byteLength: 1 },
        { buffer: 0, byteOffset: 4, byteLength: 4 },
        { buffer: 0, byteOffset: 8, byteLength: 24 },
      ],
      accessors: [
        { type: "SCALAR", componentType: 5126, count: 2, min: [0], max: [1],
          sparse: { count: 1, indices: { bufferView: 0, componentType: 5121 }, values: { bufferView: 1 } } },
        { type: "VEC3", componentType: 5126, count: 2, bufferView: 2 },
      ],
      animations: Array.from({ length: takes }, () => ({
        samplers: [0, 1].map(() => ({ input: 0, output: 1 })),
        channels: [0, 1].map((node) => ({ sampler: node, target: { node, path: "translation" } })),
      })),
    }), bin);
  }
  const bytes = file(2, 2);
  for (const index of [2, 2, 1, 2, 1]) {
    bytes[bytes.length - 32] = index;
    const result = AutoMovieIngestMotion.readGltf(bytes);
    const fresh = AutoMovieIngestMotion.readGltf(file(1, index));
    assert.equal(result.takes.length, 2);
    assert.deepEqual(result.reading.findings, [...fresh.reading.findings, ...fresh.reading.findings]);
    assert.deepEqual(result.nodes.map((node) => Object.keys(node).sort()),
      Array.from({ length: 2 }, () => ["id", "index", "name", "parent", "transform"]));
    assert.deepEqual(result.nodes.map(({ id, parent, name }) => [id, parent, name]),
      [["node_0", null, "root"], ["node_1", "node_0", "tip"]]);
    if (index === 2) {
      assert.deepEqual(result.reading.findings, [0, 1, 0, 1].map((channel) => ({
        path: "accessors[0].sparse.indices",
        reason: `They must rise below 2, but entry 0 is 2. Channel ${channel} of the clip was left out.`,
      })));
      assert.ok(result.takes.every(({ tracks }) => tracks.length === 0));
    } else {
      assert.deepEqual(result.reading.findings, []);
      for (const take of result.takes) {
        assert.deepEqual(take.tracks, fresh.takes[0]!.tracks);
        assert.equal(take.tracks.length, 2);
        assert.equal(take.tracks[0]!.times, take.tracks[1]!.times);
        assert.deepEqual(take.tracks[0]!.times, [0, 1]);
        assert.deepEqual(take.tracks[1]!.values, [0, 0, 0, 3, 0, 0]);
        take.tracks[0]!.times[1] = 9;
      }
    }
  }
});

test.each([8, 16])("opens the sparse clock index once for %i takes even on a repeated fault", (count: number): void => {
  const { structure, animation, payload, accessors } = fixture([
    { type: "SCALAR", componentType: 5121, values: [2] },
    { type: "SCALAR", componentType: 5126, values: [1] },
  ]);
  accessors[0] = {
    type: "SCALAR", count: 2, componentType: 5126,
    sparse: { count: 1, indices: { bufferView: 4, componentType: 5121 }, values: { bufferView: 5 } },
  };
  const views = structure.source.bufferViews;
  const { byteOffset } = views[4] as { byteOffset: number };
  let opens: number = 0;
  structure.source.bufferViews = new Proxy(views, {
    get(array, property): unknown {
      if (property === "4") ++opens;
      return Reflect.get(array, property, array);
    },
  });
  structure.animations = Array.from({ length: count }, () => animation);
  for (const index of [2, 1, 2]) {
    payload.setUint8(byteOffset, index);
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    opens = 0;
    const takes = readGltfTakes(structure, findings);
    assert.equal(opens, 1);
    assert.equal(takes.length, count);
    assert.equal(findings.length, index === 2 ? 3 * count : 0);
    assert.ok(findings.every(({ path }) => path === "accessors[0].sparse.indices"));
    opens = 0;
    for (const take of takes) {
      const fresh = readGltfTakes({ ...structure, animations: [animation] }, [])[0]!;
      assert.equal(take.tracks.length, index === 2 ? 0 : 3);
      assert.deepEqual(take.tracks, fresh.tracks);
    }
    assert.equal(opens, count);
  }
});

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
    ["a nonfinite final cubic tangent", ({ payload }): void => {
      payload.setFloat32((2 + 23) * 4, NaN, true);
    }, /samplers\[0\]\.output: Animation component 23/u, 2],
    ["a nonfinite translation key", ({ payload }): void => {
      payload.setFloat32((2 + 24 + 4) * 4, Infinity, true);
    }, /samplers\[1\]\.output: Animation component 4/u, 2],
    ["a nonfinite weight", ({ animation, accessors, payload }): void => {
      animation.channels[1]!.target.path = "weights";
      accessors[2] = { ...accessors[2], type: "SCALAR", count: 6 };
      payload.setFloat32((2 + 24 + 5) * 4, NaN, true);
    }, /samplers\[1\]\.output: Animation component 5/u, 2],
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

test.each([8, 16])("opens a shared raw clock once across %i takes and discards faults between imports", (count: number): void => {
  const { structure, animation, payload, accessors }: ITakeFixture = fixture();
  let reads: number = 0;
  structure.source.accessors = new Proxy(accessors, {
    get(array, property): unknown {
      if (property === "0") ++reads;
      return Reflect.get(array, property, array);
    },
  });
  structure.animations = Array.from({ length: count }, () => animation);
  for (const end of [1, 0, 2, 1]) {
    payload.setFloat32(4, end, true);
    reads = 0;
    const findings: IAutoMovieGltfInspection.IFinding[] = [];
    const takes = readGltfTakes(structure, findings);
    // Opening the link and decoding its bytes each visit accessor zero once.
    assert.ok(reads > 0 && reads <= 2);
    assert.equal(takes.length, count);
    if (end === 0) {
      assert.deepEqual(findings.map(({ path }) => path), Array.from({ length: count }, (_, i) =>
        [0, 1, 2].map((j) => `animations[${i}].samplers[${j}].input`)).flat());
      assert.ok(takes.every(({ tracks }) => tracks.length === 0));
    } else {
      assert.deepEqual(findings, []);
      for (const take of takes) {
        assert.equal(take.tracks.length, 3);
        assert.deepEqual(take.tracks[0]!.times, [0, end]);
        assert.ok(take.tracks.every(({ times }) => times === take.tracks[0]!.times));
        take.tracks[0]!.times[1] = 99;
      }
      assert.equal(payload.getFloat32(4, true), end);
    }
    reads = 0;
    for (let i: number = 0; i < count; ++i) {
      const fresh = readGltfTakes({ ...structure, animations: [animation] }, [])[0]!;
      assert.equal(fresh.tracks.length, end === 0 ? 0 : 3);
      if (end !== 0) assert.deepEqual(fresh.tracks[0]!.times, [0, end]);
    }
    assert.ok(reads >= count);
  }
});
