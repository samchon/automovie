import assert from "node:assert/strict";
import { test } from "vitest";

import { near } from "../test/trial/near";
import type { IAccelerationKey } from "./IAccelerationKey";
import { accelerationConflict } from "./accelerationConflict";

function key(second: number, value: number, rate: number | null): IAccelerationKey {
  return { statement: 0, key: 0, entry: 0, moment: 0, second, value, rate, tolerance: 0, time: 0 };
}

test("fixed endpoint acceleration encloses both signed displacement extrema and the constant-rate limit", () => {
  for (const direction of [-1, 1]) {
    const from = key(0, 0, 0);
    const to = key(1, direction, 0);
    const failure = accelerationConflict(from, to, 2);
    assert.equal(failure?.bound, "displacement");
    // A triangular speed profile has height 1 at the half second.
    near(failure.allowed, 0.5, 1e-14, "area of the triangular speed profile");
    near(failure.least!, Math.sqrt(2), 1e-14, "time to travel one metre");
    assert.equal(accelerationConflict(from, to, 4), null);
    assert.equal(accelerationConflict(from, { ...to, second: 2 }, 2), null);
    assert.equal(accelerationConflict({ ...from, rate: null }, to, 2), null);
    assert.equal(accelerationConflict(from, { ...to, second: 0 }, 2), null);
    assert.equal(accelerationConflict(from, { ...to, tolerance: 0.5 }, 2), null);
    assert.equal(accelerationConflict({ ...from, time: 0.25 }, { ...to, time: 0.25 }, 2), null);
    assert.equal(accelerationConflict(from, to, 0)?.bound, "displacement");
    assert.equal(accelerationConflict(key(0, 0, direction), key(1, direction, direction), 0), null);
    assert.equal(accelerationConflict(from, key(1, direction, 2 * direction), 0)?.bound, "rate change");
    // Constant acceleration reaches the same distance with a nonzero final speed.
    assert.equal(accelerationConflict(from, key(1, direction, 2 * direction), 2), null);
    assert.equal(accelerationConflict(from, key(1, direction, 3 * direction), 2)?.bound, "rate change");
  }
});

test("fixed endpoint acceleration accounts for the area spent reaching a different final rate", () => {
  for (const direction of [-1, 1]) {
    const from = key(0, 0, 0);
    // Accelerate for 3/4 s and brake for 1/4 s. The two trapezoids
    // have areas 9/16 and 5/16, with final speed one.
    const edge = key(1, direction * 7 / 8, direction);
    assert.equal(accelerationConflict(from, edge, 2), null);
    const outside = key(1, direction * 15 / 16, direction);
    const conflict = accelerationConflict(from, outside, 2);
    assert.equal(conflict?.bound, "displacement");
    near(conflict.allowed, 3 / 8, 1e-14, "distance apart from mean-rate travel");
    assert.equal(accelerationConflict(from, { ...outside, tolerance: 1 / 16 }, 2), null);
    assert.equal(accelerationConflict(from, key(1, direction / 8, direction), 2), null);
    assert.equal(accelerationConflict(from, key(1, 0, direction), 2)?.bound, "displacement");
  }
});

test("fixed endpoint acceleration is invariant to the origin and units of time and distance", () => {
  for (const [seconds, distance, maximum] of [
    [1 / 1024, 1024, 2147483648],
    [1024, 1 / 1024, 1 / 536870912],
    [2, 4, 2],
  ] as const) {
    const origin: number = 4503599627370496 * seconds;
    const value: number = 4503599627370496 * distance;
    const left = key(origin, value, 0);
    const right = key(origin + seconds, value + distance, 0);
    const proof = accelerationConflict(left, right, maximum);
    assert.equal(proof?.bound, "displacement");
    near(proof.allowed / distance, 0.5, 1e-14, "fraction of the required distance");
    near(proof.least! / seconds, Math.sqrt(2), 1e-14, "relative duration");
    assert.equal(accelerationConflict(left, right, 2 * maximum), null);
  }
});

test("fixed endpoint acceleration leaves a feasible nonzero-rate duration and a reversing path open", () => {
  const from = key(0, 0, 1);
  const to = key(1, 2, 1);
  const failure = accelerationConflict(from, to, 1);
  assert.equal(failure?.bound, "displacement");
  assert.ok(failure.least !== null && 1 < failure.least && failure.least < 1.5);
  // A baseline of 1 plus a triangle of height 2/3 travels 2 in 1.5 seconds.
  assert.equal(accelerationConflict(from, { ...to, second: 1.5 }, 1), null);
  assert.equal(accelerationConflict(from, key(1, 0, -1), 2), null);
  // At equal times a velocity jump is an event, outside a continuous interval.
  assert.equal(accelerationConflict(from, key(0, 0, -1), 0), null);
});

/** The bend in degrees of two links of one metre whose ends are `reach` apart. */
function bend(reach: number): number {
  return 360 / Math.PI * Math.acos(reach / 2);
}

test("fixed endpoint acceleration refuses a folded chain only where its bend cannot turn in time", () => {
  for (const [from, to] of [[1.8, 1.2], [1.2, 1.8], [2, 1.9], [0.4, 0.2]] as const) {
    const [left, right] = [key(0, bend(from), 0), key(0.5, bend(to), 0)];
    // Half of the time to speed up and half of it to slow down is the least peak.
    const least: number = 4 * Math.abs(right.value - left.value) / 0.25;
    assert.equal(accelerationConflict(left, right, least * (1 + 1e-9)), null, `${from} to ${to}`);
    assert.equal(accelerationConflict(left, right, least * (1 - 1e-9))?.bound, "displacement", `${from} to ${to}`);
  }

  // A hip that swings above its foot plays a bend whose own acceleration is known at every second.
  const swing = (second: number) => {
    const reach: number = 1.5 + 0.4 * Math.cos(3 * second);
    const speed: number = -1.2 * Math.sin(3 * second);
    const across: number = Math.sqrt(4 - reach * reach);
    return {
      bend: bend(reach),
      rate: -360 / Math.PI * speed / across,
      acceleration: -360 / Math.PI * (-3.6 * Math.cos(3 * second) / across + reach * speed * speed / across ** 3),
    };
  };
  for (const [start, end] of [[0, 0.3], [0.2, 0.9], [0.8, 1.3], [0, 2]] as const) {
    let most: number = 0;
    for (let k: number = 0; k <= 4000; ++k)
      most = Math.max(most, Math.abs(swing(start + (end - start) * k / 4000).acceleration));
    const [left, right] = [start, end].map((second) => key(second, swing(second).bend, swing(second).rate));
    assert.equal(accelerationConflict(left!, right!, most * 1.001), null, `${start} to ${end}`);
  }
});

test("fixed endpoint acceleration bounds three adjacent positions without prescribing the rates", () => {
  const epoch = 9007199254740992;
  const from = key(epoch, 0, null);
  const via = key(epoch + 2, 2, null);
  const to = key(epoch + 4, 0, null);
  assert.equal(accelerationConflict(from, to, 0.5, via)?.bound, "secants");
  // 2t - t²/2 passes through all three with acceleration -1.
  assert.equal(accelerationConflict(from, to, 1, via), null);
  assert.equal(accelerationConflict(from, to, 0.5, { ...via, tolerance: 1 }), null);
  assert.equal(accelerationConflict(from, to, 0.5, { ...via, time: 2 }), null);
  assert.equal(accelerationConflict(from, to, 0, key(epoch + 2, 0, null)), null);
});

test("joint signed endpoint speeds and acceleration bound reachable displacement including reversal, equality, and nonmonotonicity", () => {
  // O5: h=1, D=15/16, v0=v1=1/2, V=1, A=2 -> reachable maximum is 7/8 (< 15/16); h=17/16 suffices at equality.
  for (const dir of [1, -1]) {
    const left = key(0, 0, dir * 0.5);
    const right = key(1, dir * (15 / 16), dir * 0.5);
    // Uncapped acceleration alone sees A* = 7/4 <= 2 (no conflict without speed cap).
    assert.equal(accelerationConflict(left, right, 2), null);
    // Joint speed=1 & acceleration=2 catches reachable max 7/8 and gives exact duration 17/16.
    const joint = accelerationConflict(left, right, 2, undefined, 1);
    assert.equal(joint?.bound, "displacement");
    near(joint.allowed, 7 / 8, 1e-14, "joint trapezoidal reachable maximum");
    near(joint.least!, 17 / 16, 1e-14, "exact trapezoidal minimum duration");
    // Equality at h = 17/16 is feasible.
    assert.equal(accelerationConflict(left, { ...right, second: 17 / 16 }, 2, undefined, 1), null);
    // Exact boundary at D = 7/8, h = 1 is feasible.
    assert.equal(accelerationConflict(left, { ...right, value: dir * (7 / 8) }, 2, undefined, 1), null);
  }

  // O5 nonmonotonicity: D=1, v0=v1=1, V=1, A=1/2 -> feasible at h=1, impossible at h=2 (min reach 3/2 > 1).
  const start = key(0, 0, 1);
  assert.equal(accelerationConflict(start, key(1, 1, 1), 0.5, undefined, 1), null);
  const tooLong = accelerationConflict(start, key(2, 1, 1), 0.5, undefined, 1);
  assert.equal(tooLong?.bound, "displacement");
  // Sound lower bound must never forbid the feasible h=1 duration or demand > 2 s.
  assert.ok(tooLong.least === null || tooLong.least <= 1, `unexpected duration lower bound ${tooLong.least}`);
});
