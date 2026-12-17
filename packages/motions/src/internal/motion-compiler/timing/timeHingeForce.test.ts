import type { IAutoMovieMotionError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { timeHingeForce } from "./timeHingeForce";

const load = { inertia: 4, frictionTorque: 2, maxForce: 30 };

void test("the hand's peak force on a timed swing is the force it was given", (): void => {
  const radius: number = 0.8;
  const timed: ReturnType<typeof timeHingeForce> = timeHingeForce(90, load, radius, 0);
  assert.ok(timed.success);
  // Sample the minimum-jerk swing and read the greatest torque by differences.
  const at = (t: number): number => {
    const u: number = t / timed.value;
    return (Math.PI / 2) * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5);
  };
  const h: number = timed.value / 4000;
  let peak: number = 0;
  for (let t: number = h; t < timed.value - h; t += h)
    peak = Math.max(peak, (at(t + h) - 2 * at(t) + at(t - h)) / (h * h));
  const force: number = (load.inertia * peak + load.frictionTorque) / radius;
  assert.ok(Math.abs(force - load.maxForce) < 1e-2, `${force} N`);
});

void test("a force below the hinge's friction is refused with the least that turns it", (): void => {
  const refused: ReturnType<typeof timeHingeForce> = timeHingeForce(
    90,
    { ...load, maxForce: 2 },
    0.5,
    0,
  );
  const finding: IAutoMovieMotionError = readMotionFinding(refused);
  assert.equal(finding.axis, "mechanism.load.maxForce");
  assert.ok(finding.feasible?.kind === "range");
  assert.equal(finding.feasible.minimum, 4);
});

void test("a hand on the hinge line, a load without inertia and a still leaf", (): void => {
  assert.ok(!timeHingeForce(90, load, 0, 0).success);
  assert.ok(!timeHingeForce(90, { ...load, inertia: 0 }, 0.5, 0).success);
  assert.deepEqual(timeHingeForce(0, load, 0.5, 0), { success: true, value: 0 });
});
