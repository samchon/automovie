import {
  AutoMovieEngineMotionKeyChannels as Channels,
  AutoMovieEngineMotionKeyCurve as Curve,
} from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_motion_key_curve_admission(): void {
  const empty = Curve.prepare([]);
  const duplicate = Channels.prepare({
    times: [3, 3, 2],
    channels: [{ type: "scalar", values: [], interpolation: [] }],
  });
  const backwards = Curve.prepare([
    { type: "pass", time: 3, value: 2 },
    { type: "pass", time: 2, value: 0 },
  ]);
  assert.ok(
    !empty.success &&
    empty.type === "times" &&
    empty.axis === "keys.length" &&
    !duplicate.success &&
    duplicate.type === "times" &&
    duplicate.axis === "times[1]" &&
    !backwards.success &&
    backwards.type === "times" &&
    backwards.axis === "keys[1].time",
    "clock failures report the first failing input",
  );

  const shared = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 2 },
    { type: "stop", time: 2, value: 0 },
  ]);
  assert.ok(
    !shared.success &&
    shared.type === "velocity" &&
    shared.axis === "keys[1].velocity" &&
    shared.value === 2 &&
    shared.feasible?.minimum === 0 &&
    shared.feasible.maximum === 0,
    "a declared field shared by opposite slopes can be repaired at zero",
  );
  const cut = Curve.prepare([
    { type: "stop", time: 0, value: 0 },
    { type: "velocity", time: 1, value: 1, velocity: 2, after: -1 },
    { type: "stop", time: 2, value: 0 },
  ]);
  assert.ok(
    cut.success && cut.value.rateBefore(1) === 2 && cut.value.rate(1) === -1,
    "the two sides of the cut are independent",
  );
  const wrongSide = Channels.prepare({
    times: [0, 1, 2],
    channels: [
      {
        type: "scalar",
        values: [0, 1, 0],
        interpolation: [
          { type: "stop" },
          { type: "velocity", velocity: 2, after: 1 },
          { type: "stop" },
        ],
      },
    ],
  });
  assert.ok(
    !wrongSide.success &&
    wrongSide.type === "velocity" &&
    wrongSide.axis === "channels[0].interpolation[1].after" &&
    wrongSide.feasible?.minimum === -3 &&
    wrongSide.feasible.maximum === 0,
    "an authored outgoing rate gets its own field and interval",
  );

  function pair(outgoing: number, incoming: number) {
    return Curve.prepare([
      { type: "velocity", time: 0, value: 0, velocity: -999, after: outgoing },
      { type: "velocity", time: 1, value: 1, velocity: incoming, after: -999 },
    ]);
  }
  const boundary = pair(1, 4);
  const singleton = pair(0, 4);
  const impossible = pair(1, 4 + 2 ** -50);
  assert.ok(
    boundary.success &&
    boundary.value.rate(0) === 1 &&
    boundary.value.rateBefore(1) === 4 &&
    !singleton.success &&
    singleton.axis === "keys[0].after" &&
    singleton.feasible?.minimum === 1 &&
    singleton.feasible.maximum === 1 &&
    !impossible.success &&
    impossible.feasible === null,
    "exact equality and adjacent impossible tangent",
  );

  const flat = Curve.prepareVector([
    {
      type: "velocity",
      time: 1,
      value: { x: 0, y: 0, z: 0 },
      velocity: { x: 1, y: 3, z: 0 },
    },
    { type: "stop", time: 2, value: { x: 1, y: 0, z: 1 } },
  ]);
  assert.ok(
    !flat.success &&
    flat.type === "velocity" &&
    flat.axis === "keys[0].velocity.y" &&
    flat.value === 3 &&
    flat.feasible?.minimum === 0 &&
    flat.feasible.maximum === 0,
    "the first failing component names a flat y lane",
  );

  const keys: readonly Curve.IKey[] = [
    { type: "stop", time: 0, value: 0 },
    { type: "stop", time: 1, value: -180 },
    { type: "stop", time: 2, value: 720 },
  ];
  const wrapped = Curve.prepare(keys, { angle: true });
  const winding = Curve.prepare(keys);
  assert.ok(
    wrapped.success &&
    wrapped.value.at(1) === 180 &&
    wrapped.value.at(2) === 360 &&
    winding.success &&
    winding.value.at(2) === 720,
    "positive half-turn tie preserves explicit winding when requested",
  );
}
