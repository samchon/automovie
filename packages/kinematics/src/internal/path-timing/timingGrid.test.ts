import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { lengthRows } from "./lengthRows";
import { numberRows } from "./numberRows";
import { sweepRun } from "./sweepRun";
import { timingGrid } from "./timingGrid";

const a = 0.5;
const unit = Number.EPSILON / 2;
const track: ITimingTrack = {
  index: 0,
  along: false,
  knots: Float64Array.of(0, 1),
  cubics: Float64Array.of(0, 1, 0, 0),
  squares: new Float64Array(0),
  speed: 1,
  gain: 4,
  braking: 4,
  jerk: Infinity,
};

test("the last representable halves retain their own length and direction bounds", () => {
  const width = 16_384 * unit;
  const change = 1024 / width;
  const length: ITimingTrack = {
    ...track, index: 1, along: true,
    knots: Float64Array.of(0, a, a + width, 1),
    cubics: Float64Array.of(0, 0, 0, 0, change, change * change / 2, 0, 0, 0, 0, 0, 0),
    squares: Float64Array.of(1, 1, 1025 * 1025),
  };
  const places = timingGrid([track, length], 0, 1);
  assert.ok(places.length <= 101 + width / unit);
  assert.ok(places.every((at, index) => index === 0 || at > places[index - 1]!));
  assert.ok(places.includes(a + unit));
  const close = Float64Array.of(0, a + unit, a + 2 * unit, 1);
  for (const along of [true, false]) {
    const one = {
      ...track, along, knots: close,
      squares: Float64Array.of(1, 9, 1),
      cubics: along ? new Float64Array(12) : Float64Array.of(0, 1, 0, 0, a, 3, 0, 0, a, 1, 0, 0),
    };
    const bound = (along ? lengthRows : numberRows)(one, close[1]!, close[2]!);
    assert.ok(bound.some(({ left, by }) => by === "speed" && left === 9));
  }
});

test("coincident breaks merge but nearby ones still bound a narrow peak", () => {
  const h = 8192 * unit;
  const peak = {
    ...track,
    knots: Float64Array.of(0, a, a + h, 1),
    cubics: Float64Array.of(0, 1, 0, 0, a, 1, 48 / h, -32 / (h * h), a + 17 * h, 1, 0, 0),
  };
  const boundaries = [unit, a, a + h, a + h + unit, 1 - unit];
  const extra = { ...track, knots: Float64Array.of(0, ...boundaries, 1), cubics: new Float64Array(24) };
  const places = timingGrid([peak, extra], 0, 1);
  assert.deepEqual(places.filter((point) => boundaries.includes(point)), boundaries);
  const run = sweepRun([peak], { from: 0, to: 1, start: 0, end: 0 });
  assert.ok(run.success);
  const written = run.value.draw(run.value.least);
  assert.ok(written.success);
  const { coefficients, times } = written.value;
  const at = coefficients.findIndex((x, i) => i % 4 === 0 && x === a);
  assert.ok(at >= 0);
  assert.equal(coefficients[at + 4], a + h);
  const duration = times[at / 4 + 1]! - times[at / 4]!;
  assert.ok(duration > 0);
  for (let index = 0; index <= 16; ++index) {
    const t = duration * index / 16;
    const u = t * (coefficients[at + 1]! + t * coefficients[at + 2]!) / h;
    const rate = coefficients[at + 1]! + 2 * t * coefficients[at + 2]!;
    const slope = 1 + 96 * u * (1 - u);
    const acceleration = (96 - 192 * u) * rate * rate / h + 2 * slope * coefficients[at + 2]!;
    assert.ok(Math.abs(rate * slope) <= peak.speed);
    assert.ok(Math.abs(acceleration) <= peak.gain);
  }
});
