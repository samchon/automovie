import { AutoMovieEngineMotionKeyChannels as Channels } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_motion_key_channels_peak(): void {
  const epsilon: number = 1e-12;
  const vector = (x: number, z: number): IAutoMovieVector3 => ({
    x,
    y: -2 * x,
    z,
  });
  const quarterTurn: IAutoMovieQuaternion = {
    x: 0,
    y: Math.SQRT1_2,
    z: 0,
    w: Math.SQRT1_2,
  };
  const props = {
    times: [2, 4, 7],
    channels: [
      {
        type: "scalar",
        values: [0, 4, 7],
        interpolation: [
          { type: "stop" },
          { type: "stop" },
          { type: "velocity", velocity: 2 },
        ],
      },
      {
        type: "vector",
        values: [vector(0, 5), vector(4, 5), vector(7, 5)],
        interpolation: [
          { type: "stop" },
          { type: "stop" },
          { type: "velocity", velocity: vector(2, 0) },
        ],
      },
      {
        type: "rotation",
        values: [{ x: 0, y: 0, z: 0, w: 1 }, quarterTurn, quarterTurn],
        interpolation: [{ type: "stop" }, { type: "stop" }, { type: "stop" }],
      },
    ],
  } as const satisfies Channels.IProps;
  const defaults = Channels.prepare(props);
  const playback = Channels.prepare({ ...props, peak: false });
  if (!defaults.success) throw new Error(defaults.fix);
  if (!playback.success) throw new Error(playback.fix);
  const [scalar, position, rotation] = playback.value.channels;
  for (const [i, peak] of [15 / 4, 2].entries()) {
    const [scalarPeak, vectorPeak] = defaults.value.channels;
    assert.ok(
      nclose(scalarPeak.peak(i) ?? NaN, peak, epsilon) &&
    nclose(vectorPeak.peak(i) ?? NaN, peak * Math.sqrt(5), epsilon) &&
    scalar.peak(i) === undefined &&
    position.peak(i) === undefined &&
    nclose(scalar.segments[i]!.speedBound, i === 0 ? 10 : 2, epsilon) &&
    nclose(position.segments[i]!.speedBound, scalar.segments[i]!.speedBound * Math.sqrt(5), epsilon),
      "the opt-out omits only the scalar and vector peak estimates",
    );
  }
  assert.ok(
    nclose(rotation.peak(0) ?? NaN, (15 * Math.PI) / 32, epsilon) &&
    scalar.within({ low: 0, high: 7 }).within &&
    !scalar.within({ low: 0, high: 6 }).within &&
    vclose(position.segments[0]!.box.low, { x: 0, y: -8, z: 5 }, epsilon) &&
    vclose(position.segments[0]!.box.high, { x: 4, y: 0, z: 5 }, epsilon) &&
    scalar.times === playback.value.times &&
    position.times === playback.value.times &&
    rotation.times === playback.value.times,
    "the rotation estimate and scalar and vector position proofs remain available",
  );

  const read = playback.value.prepareRead([
    { channel: 1, demand: "sample" },
    { channel: 0, demand: "sample" },
    { channel: 0, demand: "incomingRate" },
    { channel: 1, demand: "incomingRate" },
  ]);
  if (!read.success) throw new Error(read.fix);
  // The second span has value 4 + 3u² and rate 2u for u = (t - 4) / 3.
  for (const [t, value, out, incoming] of [
    [7, 7, 0, 2],
    [3, 2, 15 / 4, 15 / 4],
    [1, 0, 0, 0],
    [5.5, 4.75, 1, 1],
    [8, 7, 0, 0],
    [4, 4, 0, 0],
  ] as const) {
    const [v, s, sBefore, vBefore] = read.value(t);
    assert.ok(
      nclose(s.value, value, epsilon) &&
    nclose(s.rate, out, epsilon) &&
    nclose(sBefore, incoming, epsilon) &&
    vclose(v.value, vector(value, 5), epsilon) &&
    vclose(v.rate, vector(out, 0), epsilon) &&
    vclose(vBefore, vector(incoming, 0), epsilon),
      `aligned playback at ${t} s`,
    );
    v.value.x = 99;
    v.rate.x = 99;
    const [repeat] = read.value(t);
    assert.ok(
      vclose(repeat.value, vector(value, 5), epsilon) &&
    vclose(repeat.rate, vector(out, 0), epsilon),
      "reads return fresh vector values and rates",
    );
  }

  const nonfinite = Channels.prepare({
    times: [0, 2 ** -1022],
    peak: false,
    channels: [
      {
        type: "vector",
        values: [
          { x: 0, y: 0, z: 0 },
          { x: 0.625, y: 0.625, z: 0 },
        ],
        interpolation: [{ type: "stop" }, { type: "stop" }],
      },
    ],
  });
  const opposing = Channels.prepare({
    times: [0, 1],
    peak: false,
    channels: [
      {
        type: "scalar",
        values: [0, 1],
        interpolation: [{ type: "velocity", velocity: -1 }, { type: "stop" }],
      },
    ],
  });
  assert.ok(
    !nonfinite.success &&
    nonfinite.type === "domain" &&
    nonfinite.axis === "channels[0].values[1]" &&
    !opposing.success &&
    opposing.type === "velocity" &&
    opposing.axis === "channels[0].interpolation[0].velocity",
    "the opt-out retains domain and authored tangent refusals",
  );
}
