import {
  AutoMovieEngineMotionKeyChannels as Channels,
  AutoMovieEngineMotionKeyCurve as Curve,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_motion_key_channels(): void {
  const times: number[] = [2, 4, 7];
  const scalarValues: number[] = [0, 4, 1];
  const vectorValues: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 5 },
    { x: 4, y: -4, z: 5 },
    { x: 1, y: -1, z: 5 },
  ];
  const after: IAutoMovieVector3 = { x: -1, y: 1, z: 0 };
  const result = Channels.prepare({
    times,
    channels: [
      {
        type: "scalar",
        values: scalarValues,
        interpolation: [
          { type: "velocity", velocity: -100, after: 2 },
          { type: "velocity", velocity: 1, after: -1 },
          { type: "velocity", velocity: -1, after: 100 },
        ],
      },
      {
        type: "vector",
        values: vectorValues,
        interpolation: [
          { type: "velocity", velocity: { x: 2, y: -2, z: 0 } },
          {
            type: "velocity",
            velocity: { x: 1, y: -1, z: 0 },
            after,
          },
          { type: "velocity", velocity: { x: -1, y: 1, z: 0 } },
        ],
      },
    ],
  });
  if (!result.success) throw new Error(result.fix);
  const { channels, prepareRead }: typeof result.value = result.value;
  const [scalar, vector] = channels;
  assert.ok(
    scalar.times === result.value.times &&
    vector.times === result.value.times &&
    Object.isFrozen(scalar.times) &&
    Object.isFrozen(vector.segments[0]!.box.low),
    "all readers retain the same frozen clock",
  );
  assert.deepEqual(
    [
    scalar.sample(2),
    scalar.rateBefore(2),
    scalar.sample(4),
    scalar.rateBefore(4),
    scalar.sample(7),
    scalar.rateBefore(7),
    scalar.sample(9),
    scalar.sample(0),
],
    [
    { value: 0, rate: 2 },
    0,
    { value: 4, rate: -1 },
    1,
    { value: 1, rate: 0 },
    -1,
    { value: 1, rate: 0 },
    { value: 0, rate: 0 },
],
    "stored values, incoming rates and outgoing rates",
  );
  const first: { channel: 1; demand: "sample" } = {
    channel: 1,
    demand: "sample",
  };
  const read = prepareRead([
    first,
    { channel: 0, demand: "rate" },
    { channel: 0, demand: "sample" },
    { channel: 1, demand: "value" },
    { channel: 0, demand: "incomingRate" },
    { channel: 1, demand: "sample" },
  ]);
  if (!read.success) throw new Error(read.fix);
  const single = Curve.prepare([
    { type: "velocity", time: 2, value: 0, velocity: 2 },
    { type: "velocity", time: 4, value: 4, velocity: 1, after: -1 },
    { type: "velocity", time: 7, value: 1, velocity: -1 },
  ]);
  const standaloneVector = Curve.prepareVector([
    {
      type: "velocity",
      time: 2,
      value: { x: 0, y: 0, z: 5 },
      velocity: { x: 2, y: -2, z: 0 },
    },
    {
      type: "velocity",
      time: 4,
      value: { x: 4, y: -4, z: 5 },
      velocity: { x: 1, y: -1, z: 0 },
      after: { x: -1, y: 1, z: 0 },
    },
    {
      type: "velocity",
      time: 7,
      value: { x: 1, y: -1, z: 5 },
      velocity: { x: -1, y: 1, z: 0 },
    },
  ]);
  if (!single.success) throw new Error(single.fix);
  if (!standaloneVector.success) throw new Error(standaloneVector.fix);
  times[1] = 3;
  scalarValues[1] = 100;
  vectorValues[1]!.z = 100;
  after.x = 100;
  Reflect.set(first, "channel", 0);
  for (const t of [4, 6, 0, 3, 7, 2, 100]) {
    const [v, r, s, p, incoming, duplicate] = read.value(t);
    const scalarSample: Curve.ISample<number, number> = s;
    const vectorSample: Curve.ISample<IAutoMovieVector3, IAutoMovieVector3> = v;
    assert.deepEqual(
      [scalarSample, r, incoming, vectorSample, p, duplicate],
      [
    single.value.sample(t),
    single.value.rate(t),
    single.value.rateBefore(t),
    standaloneVector.value.sample(t),
    standaloneVector.value.at(t),
    standaloneVector.value.sample(t),
],
      "one clock gives the standalone scalar and vector samples",
    );
    vectorSample.value.z = 999;
    vectorSample.rate.x = 999;
    assert.deepEqual(
      read.value(t)[0],
      standaloneVector.value.sample(t),
      "each read returns fresh vectors",
    );
  }
  const widened: readonly Channels.IChannel[] = [
    { type: "scalar", values: [4], interpolation: [{ type: "stop" }] },
    {
      type: "vector",
      values: [{ x: 1, y: 2, z: 3 }],
      interpolation: [{ type: "stop" }],
    },
  ];
  const hold = Channels.prepare({ times: [8], channels: widened });
  if (!hold.success) throw new Error(hold.fix);
  const mixed = hold.value.prepareRead([
    { channel: 0, demand: "sample" },
    { channel: 1, demand: "sample" },
  ]);
  if (!mixed.success) throw new Error(mixed.fix);
  type Sample =
    | Curve.ISample<number, number>
    | Curve.ISample<IAutoMovieVector3, IAutoMovieVector3>
    | Curve.ISample<IAutoMovieQuaternion, IAutoMovieVector3 | undefined>;
  const samples: readonly Sample[] = mixed.value(8);
  for (const sample of samples)
    if (typeof sample.rate === "number")
      assert.ok(sample.value === 4, "scalar rate narrows the complete sample");
    else
      assert.ok(
        typeof sample.value === "object" &&
    "z" in sample.value &&
    sample.value.z === 3 &&
    sample.rate?.x === 0,
        "held vector sample has zero rate",
      );
  assert.ok(
    hold.value.channels.every((channel: Channels.IPreparedChannel): boolean => channel.segments.length === 0),
    "one key has no segments",
  );
  for (const index of [-1, 0.5, 2]) {
    const refused = prepareRead([{ channel: index, demand: "rate" }]);
    assert.ok(
      !refused.success &&
    refused.type === "channel" &&
    refused.axis === "selections[0].channel" &&
    refused.value === index,
      "invalid indices name the actual slot",
    );
  }
  const empty = Channels.prepare({ times: [1, 2], channels: [] });
  if (!empty.success) throw new Error(empty.fix);
  const noReads = empty.value.prepareRead([]);
  assert.ok(noReads.success && noReads.value(1.5).length === 0, "zero channels need no clock read");
  const misaligned = Channels.prepare({
    times: [1, 2],
    channels: [
      { type: "scalar", values: [1, 2], interpolation: [{ type: "stop" }] },
    ],
  });
  assert.ok(
    !misaligned.success &&
    misaligned.type === "count" &&
    misaligned.axis === "channels[0].interpolation.length" &&
    misaligned.feasible?.minimum === 2 &&
    misaligned.feasible.maximum === 2,
    "count tracks the wrong array",
  );
}
