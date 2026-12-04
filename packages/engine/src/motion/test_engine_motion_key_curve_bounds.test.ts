import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_motion_key_curve_bounds(): void {
  const scalar = Curve.prepare([
    { type: "velocity", time: 0, value: 0, velocity: 4 },
    { type: "velocity", time: 1, value: 1, velocity: 1 },
  ]);
  if (!scalar.success) throw new Error(scalar.fix);
  const segment: Curve.IScalarSegment = scalar.value.segments[0]!;
  const inside: Curve.IWithin = scalar.value.within({ low: 0, high: 1 });
  assert.ok(
    segment.range.low === 0 &&
    segment.range.high >= 4 / 3 &&
    segment.range.high > 1 &&
    inside.within &&
    inside.segments[0] === true,
    "the split certifies both halves beyond the original hull",
  );
  assert.ok(
    scalar.value.rate(0) === 4 &&
    scalar.value.rateBefore(1) === 1 &&
    segment.speedBound >= 4,
    "closed endpoint tangents are within the bound",
  );
  for (let i: number = 0; i <= 1000; ++i) {
    const sample: Curve.ISample<number, number> = scalar.value.sample(i / 1000);
    assert.ok(
      sample.value >= 0 &&
    sample.value <= 1 &&
    Math.abs(sample.rate) <= segment.speedBound,
      "sampled scalar positions and rates obey the separate certificates",
    );
  }

  const rate = { x: 1, y: 1, z: 1 };
  const vector = Curve.prepareVector([
    { type: "velocity", time: 0, value: { x: 0, y: 0, z: 0 }, velocity: rate },
    { type: "velocity", time: 1, value: rate, velocity: rate },
  ]);
  if (!vector.success) throw new Error(vector.fix);
  // The nearest binary64 sqrt(3) is below the real norm. The following double
  // is above it: (7800463371553963 / 2^52)^2 > 3.
  assert.ok(
    vector.value.segments[0]!.speedBound >= 7800463371553963 / 2 ** 52,
    "constant-speed vector bound rounds the norm upward",
  );
  const moving = Curve.prepareVector([
    { type: "stop", time: 3, value: { x: -2, y: 3, z: 2 } },
    { type: "stop", time: 5, value: { x: 1, y: -1, z: 14 } },
  ]);
  if (!moving.success) throw new Error(moving.fix);
  const { box, speedBound }: Curve.IVectorSegment = moving.value.segments[0]!;
  assert.ok(
    box.low.x === -2 && box.low.y === -1 && box.low.z === 2 &&
    box.high.x === 1 && box.high.y === 3 && box.high.z === 14 &&
    speedBound === 65 / 2 && moving.value.peak(0) === 195 / 16,
    "the position and derivative control hulls have independent bounds",
  );
  for (let i: number = 0; i <= 1000; ++i) {
    const { value, rate } = moving.value.sample(3 + i / 500);
    assert.ok(
      value.x >= box.low.x && value.x <= box.high.x &&
    value.y >= box.low.y && value.y <= box.high.y &&
    value.z >= box.low.z && value.z <= box.high.z &&
    Math.hypot(rate.x, rate.y, rate.z) <= speedBound,
      "the sweep encloses every sampled position and rates stay bounded",
    );
  }
  const held = Curve.prepare([{ type: "stop", time: 0, value: 1 }]);
  if (!held.success) throw new Error(held.fix);
  assert.ok(
    held.value.within({ low: 1, high: 1 }).within &&
    !held.value.within({ low: 0, high: 0.5 }).within &&
    !held.value.within({ low: 2, high: 1 }).within,
    "held value participates even with no segments",
  );
}
