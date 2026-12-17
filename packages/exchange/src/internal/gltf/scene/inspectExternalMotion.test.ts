import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExternalMotionInspection } from "@automovie/interface";

import { inspectExternalModelBytes } from "../inspectExternalModelBytes";
import { inspectExternalMotion } from "./inspectExternalMotion";

describe("inspectExternalMotion", (): void => {
  test("maps all prepared parent links of a deep chain and keeps the leaf track", (): void => {
    const depth: number = 16384;
    const { props }: IMotionFixture = motionFixture();
    props.nodes = Array.from({ length: depth }, (): Record<string, never> => ({}));
    props.parentByIndex = Array.from(
      { length: depth },
      (_: unknown, index: number): number | undefined =>
        index + 1 < depth ? index + 1 : undefined,
    );
    props.animations = [{
      samplers: [{ input: 0, output: 3 }],
      channels: [{ sampler: 0, target: { node: 0, path: "rotation" } }],
    }];
    const motion: IAutoMovieExternalMotionInspection | undefined =
      inspectExternalMotion(props);
    assert.ok(motion);
    assert.equal(motion.nodes.length, depth);
    assert.ok(motion.nodes.every((node: IAutoMovieExternalMotionInspection["nodes"][number], index: number): boolean =>
      node.parent === (index + 1 < depth ? "node_" + (index + 1) : null)));
    assert.equal(motion.takes.length, 1);
    assert.deepEqual(motion.takes[0]?.tracks, [{
      channel: { kind: "node", node: "node_0", path: "rotation" },
      times: [0, 1],
      values: [0, 0, 0, 1, 0, 0, 0, 1],
      interpolation: "linear",
    }]);
  });

  test("keeps cubic tangents, step samples and shared clocks detached", (): void => {
    const { props, payload }: IMotionFixture = motionFixture();
    const motion: IAutoMovieExternalMotionInspection | undefined =
      inspectExternalMotion(props);
    const take: IAutoMovieExternalMotionInspection["takes"][number] | undefined = motion?.takes[0];
    assert.ok(take);
    assert.deepEqual([take.name, take.duration, take.loop], ["Walk", 1, "none"]);
    assert.deepEqual(take.tracks, [
      {
        channel: { kind: "node", node: "node_0", path: "rotation" },
        times: [0, 1],
        values: CUBIC,
        interpolation: "cubicspline",
      },
      {
        channel: { kind: "node", node: "node_0", path: "translation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0],
        interpolation: "step",
      },
      {
        channel: { kind: "node", node: "node_1", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0, 0, 1],
        interpolation: "linear",
      },
    ]);
    take.tracks[0]!.times[0] = 8;
    payload.setFloat32(4, 6, true);
    assert.deepEqual(take.tracks[1]?.times, [0, 1]);
    assert.deepEqual(take.tracks[2]?.times, [0, 1]);
  });

  test("keeps source take order and gives each take ownership of shared sampler data", (): void => {
    const { props }: IMotionFixture = motionFixture();
    props.animations = [
      {
        name: "Zulu",
        samplers: [{ input: 0, output: 3 }],
        channels: [{ sampler: 0, target: { node: 1, path: "rotation" } }],
      },
      {
        name: "Alpha",
        samplers: [{ input: 0, output: 3 }],
        channels: [{ sampler: 0, target: { node: 0, path: "rotation" } }],
      },
    ];

    const result: IAutoMovieExternalMotionInspection | undefined =
      inspectExternalMotion(props);
    assert.ok(result);
    assert.deepEqual(
      result.takes.map(({ id, name, tracks }: IAutoMovieExternalMotionInspection["takes"][number]): [string, string | null, IAutoMovieExternalMotionInspection["takes"][number]["tracks"][number]["channel"]] => [id, name, tracks[0]!.channel]),
      [
        ["clip_0", "Zulu", { kind: "node", node: "node_1", path: "rotation" }],
        ["clip_1", "Alpha", { kind: "node", node: "node_0", path: "rotation" }],
      ],
    );
    result.takes[0]!.tracks[0]!.values[3] = 0;
    assert.deepEqual(result.takes[1]!.tracks[0]!.values, [0, 0, 0, 1, 0, 0, 0, 1]);
  });

  const refusals: readonly [string, (fixture: IMotionFixture) => void, RegExp][] = [
    ["requires samplers", ({ animation }: IMotionFixture): void => { animation.samplers.length = 0; },
      /needs at least one sampler and channel/u],
    ["requires channels", ({ animation }: IMotionFixture): void => { animation.channels.length = 0; },
      /needs at least one sampler and channel/u],
    ["requires a valid sampler index", ({ animation }: IMotionFixture): void => { animation.channels[0]!.sampler = 99; },
      /channels\[0\]\.sampler/u],
    ["requires a target object", ({ animation, props }: IMotionFixture): void => {
      props.animations = [{ ...animation, channels: [{ sampler: 0, target: [] }] }];
    }, /channels\[0\]\.target must be an object/u],
    ["requires a valid target node", ({ animation }: IMotionFixture): void => { animation.channels[0]!.target.node = 99; },
      /channels\[0\]\.target\.node/u],
    ["refuses an unsupported target path", ({ animation }: IMotionFixture): void => { animation.channels[0]!.target.path = "pointer"; },
      /target\.path must be translation, rotation, scale, or weights/u],
    ["refuses repeated node and path targeting", ({ animation }: IMotionFixture): void => { animation.channels.push(animation.channels[0]!); },
      /duplicates the rotation channel/u],
    ["requires a valid input accessor", ({ animation }: IMotionFixture): void => { animation.samplers[0]!.input = 99; },
      /samplers\[0\]\.input/u],
    ["requires a valid output accessor", ({ animation }: IMotionFixture): void => { animation.samplers[0]!.output = 99; },
      /samplers\[0\]\.output/u],
    ["refuses unsupported interpolation", ({ animation }: IMotionFixture): void => { animation.samplers[0]!.interpolation = "SPLINE"; },
      /interpolation must be LINEAR, STEP, or CUBICSPLINE/u],
    ["requires FLOAT SCALAR clocks", ({ accessors }: IMotionFixture): void => { accessors[0]!.componentType = 5123; },
      /input must resolve to a non-sparse FLOAT SCALAR accessor/u],
    ["requires the channel's vector shape", ({ accessors }: IMotionFixture): void => { accessors[1]!.type = "VEC3"; },
      /output must resolve to a non-sparse FLOAT VEC4 accessor/u],
    ["refuses sparse motion outputs", ({ accessors }: IMotionFixture): void => { accessors[1]!.sparse = {}; },
      /output must resolve to a non-sparse FLOAT VEC4 accessor/u],
    ["refuses a negative first key time", ({ payload }: IMotionFixture): void => { payload.setFloat32(0, -1, true); },
      /keyframe times must be non-negative and strictly increasing/u],
    ["refuses a repeated key time", ({ payload }: IMotionFixture): void => { payload.setFloat32(4, 0, true); },
      /keyframe times must be non-negative and strictly increasing/u],
    ["checks cubic rotation group width", ({ accessors }: IMotionFixture): void => { accessors[1]!.count = 5; },
      /does not match the rotation keyframe arity/u],
    ["checks that weight output divides into complete groups", ({ animation }: IMotionFixture): void => {
      animation.channels[0]!.target.path = "weights";
      animation.samplers[0]!.output = 0;
    }, /does not match the weights keyframe arity/u],
    ["checks the unit quaternion value independently of cubic tangents", ({ payload }: IMotionFixture): void => {
      payload.setFloat32(36, 0.5, true);
    }, /contains a non-unit rotation keyframe/u],
    ["requires a string clip name", ({ props, animation }: IMotionFixture): void => {
      props.animations = [{ ...animation, name: 42 }];
    }, /animations\[0\]\.name must be a string/u],
  ];
  for (const [title, edit, reason] of refusals)
    test(title, (): void => {
      const fixture: IMotionFixture = motionFixture();
      edit(fixture);
      assert.throws((): ReturnType<typeof inspectExternalMotion> => inspectExternalMotion(fixture.props), reason);
    });

  test("leaves an empty animation list absent while the motion profile requires a take", (): void => {
    const { props }: IMotionFixture = motionFixture();
    props.animations = [];
    assert.equal(inspectExternalMotion(props), undefined);
    assert.throws(
      (): ReturnType<typeof inspectExternalModelBytes> => inspectExternalModelBytes({
        path: "empty.gltf",
        profile: "gltf-motion-v1",
        bytes: new TextEncoder().encode('{"asset":{"version":"2.0"}}'),
      }),
      /animation/u,
    );
  });
});

interface IMotionFixture {
  props: Parameters<typeof inspectExternalMotion>[0];
  animation: {
    name: string;
    samplers: { input: number; output: number; interpolation?: string }[];
    channels: { sampler: number; target: { node: number; path: string } }[];
  };
  accessors: {
    bufferView: number;
    componentType: number;
    count: number;
    type: string;
    sparse?: object;
  }[];
  payload: DataView;
}

const CUBIC: readonly number[] = [
  0, 0, 0, 0,
  0, 0, 0, 1,
  1, 0, 0, 0,
  -1, 0, 0, 0,
  0, 0, 1, 0,
  0, 1, 0, 0,
];

function motionFixture(): IMotionFixture {
  const arrays: readonly (readonly number[])[] = [
    [0, 1],
    CUBIC,
    [0, 0, 0, 1, 0, 0],
    [0, 0, 0, 1, 0, 0, 0, 1],
  ];
  const buffer: Uint8Array = new Uint8Array(4 * arrays.flat().length);
  const payload: DataView = new DataView(buffer.buffer);
  let byteOffset: number = 0;
  const bufferViews: IBufferView[] = arrays.map((values: readonly number[]): IBufferView => {
    const view: IBufferView = { buffer: 0, byteOffset, byteLength: values.length * 4 };
    for (const value of values) {
      payload.setFloat32(byteOffset, value, true);
      byteOffset += 4;
    }
    return view;
  });
  const accessors: IMotionFixture["accessors"] = [
    { bufferView: 0, componentType: 5126, count: 2, type: "SCALAR" },
    { bufferView: 1, componentType: 5126, count: 6, type: "VEC4" },
    { bufferView: 2, componentType: 5126, count: 2, type: "VEC3" },
    { bufferView: 3, componentType: 5126, count: 2, type: "VEC4" },
  ];
  const animation: IMotionFixture["animation"] = {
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
  return {
    props: {
      path: "walk.gltf",
      byteLength: buffer.byteLength,
      animations: [animation],
      nodes: [{ children: [1] }, {}],
      parentByIndex: [undefined, 0],
      source: { accessors, bufferViews, payloads: [buffer] },
    },
    animation,
    accessors,
    payload,
  };
}

interface IBufferView {
  buffer: number;
  byteOffset: number;
  byteLength: number;
}
