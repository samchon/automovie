import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCoreMotionChainCrack } from "../../motion/evaluation/IAutoMovieCoreMotionChainCrack";
import { prepareChainCrack } from "./prepareChainCrack";

const CORD: IAutoMovieCoreMotionChainCrack = {
  length: 4,
  loopScale: 0.25,
  taper: { rootRadius: 0.02, tipRadius: 0.01 },
  release: { time: 2, speed: 2 },
};
const ZERO = { x: 0, y: 0, z: 0 };
const TOLERANCE: number = 1e-12;

function prepare(cord: IAutoMovieCoreMotionChainCrack): IAutoMovieCoreMotionChainCrack.IPrepared {
  const built = prepareChainCrack(cord);
  assert.ok(built.success);
  return built.value;
}

describe("prepareChainCrack", (): void => {
  test("propagates the travelling loop with inverse-radius whip speed and exact arrival time", (): void => {
    // rootRadius = 0.02, tipRadius = 0.01 -> radiusRatio = 0.5, meanRadiusRatio = 0.75.
    // length = 4 m, initialSpeed = 3 m/s -> duration = 4 * 0.75 / 3 = 1 s, terminalSpeed = 6 m/s.
    const prepared = prepareChainCrack({
      length: 4,
      loopScale: 0.25,
      taper: { rootRadius: 0.02, tipRadius: 0.01 },
      release: { time: 2, speed: 3 },
    });
    assert.equal(prepared.success, true);
    if (!prepared.success) return;

    assert.equal(prepared.value.start, 2);
    assert.ok(Math.abs(prepared.value.end - 3) <= 1e-15);
    assert.deepEqual(prepared.value.instants, [
      { label: "release", time: 2 },
      { label: "crack", time: 3 },
    ]);

    // Before release: arc = 0, speed = 0, velocity = 0, root position = (0, 0, 0).
    const before = prepared.value.at(1.5);
    assert.equal(before.arc, 0);
    assert.equal(before.speed, 0);
    assert.deepEqual(before.position(0), { x: 0, y: 0, z: 0 });
    assert.deepEqual(before.velocity(2), { x: 0, y: 0, z: 0 });

    // At release (t = 2): arc = 0, speed = initialSpeed = 3 m/s.
    const atRelease = prepared.value.at(2);
    assert.equal(atRelease.arc, 0);
    assert.ok(Math.abs(atRelease.speed - 3) <= 1e-15);

    // At crack (t = 3): arc = length = 4 m, speed = terminalSpeed = 6 m/s; tip velocity peaks along +Z.
    const atCrack = prepared.value.at(3);
    assert.equal(atCrack.arc, 4);
    assert.ok(Math.abs(atCrack.speed - 6) <= 1e-15);
    assert.ok(atCrack.velocity(4).z > 10);

    // After crack (t = 3.5): speed returns to 0 while arc stays at 4 m.
    const after = prepared.value.at(3.5);
    assert.equal(after.arc, 4);
    assert.equal(after.speed, 0);
  });

  test("integrates the linear reciprocal speed between the named instants", (): void => {
    // Speed grows as 1 / radius: 2 m/s at the root, 4 m/s at the half-radius tip.
    const plan = prepare(CORD);
    assert.deepEqual(plan.instants, [
      { label: "release", time: 2 },
      { label: "crack", time: 3.5 },
    ]);
    assert.ok(nclose(plan.start, 2, TOLERANCE));
    assert.ok(nclose(plan.end, 3.5, TOLERANCE));
    for (const [time, arc, speed] of [[2, 0, 2], [2.875, 2, 8 / 3], [3.5, 4, 4]] as const) {
      assert.ok(nclose(plan.at(time).arc, arc, TOLERANCE));
      assert.ok(nclose(plan.at(time).speed, speed, TOLERANCE));
    }
    const uniform = prepare({ ...CORD, taper: { rootRadius: 0.02, tipRadius: 0.02 } });
    assert.ok(nclose(uniform.end, 4, TOLERANCE));
    assert.ok(nclose(uniform.at(3).arc, 2, TOLERANCE));
    assert.ok(nclose(uniform.at(3).speed, 2, TOLERANCE));
  });

  test("keeps a fixed material root and unit arc derivative when readings rewind", (): void => {
    const plan = prepare(CORD);
    const crestTime: number = 2.875;
    const at = plan.at(crestTime);
    const crest = { x: 0, y: (1 - 1 / Math.cosh(8)) / 2, z: 2 - Math.tanh(8) / 2 };
    assert.ok(vclose(at.position(0), ZERO, TOLERANCE));
    assert.ok(vclose(at.velocity(0), ZERO, TOLERANCE));
    assert.ok(vclose(at.position(2), crest, TOLERANCE));
    const left = at.position(1.8 - 1e-6);
    const right = at.position(1.8 + 1e-6);
    assert.ok(nclose(Math.hypot(right.y - left.y, right.z - left.z) / 2e-6, 1, 1e-8));
    assert.ok(vclose(plan.at(1).position(4), plan.at(2).position(4), TOLERANCE));
    assert.ok(vclose(plan.at(1).velocity(4), ZERO, TOLERANCE));
    assert.ok(vclose(plan.at(crestTime).position(2), crest, TOLERANCE));
  });

  test("owns incoming tip velocity at the crack and holds the frame after it", (): void => {
    const plan = prepare(CORD);
    const arrived = plan.at(3.5);
    assert.ok(vclose(arrived.velocity(4), {
      x: 0,
      y: (8 * Math.tanh(16)) / Math.cosh(16),
      z: 8 * (1 - 1 / Math.cosh(16) ** 2),
    }, TOLERANCE));
    assert.ok(vclose(plan.at(4).position(4), arrived.position(4), TOLERANCE));
    assert.ok(vclose(plan.at(4).velocity(4), ZERO, TOLERANCE));
  });

  test("names the field preventing admission", (): void => {
    for (const [props, axis] of [
      [{ ...CORD, length: 0 }, "length"],
      [{ ...CORD, loopScale: 0 }, "loopScale"],
      [{ ...CORD, taper: { ...CORD.taper, rootRadius: 0 } }, "taper.rootRadius"],
      [{ ...CORD, taper: { rootRadius: 0.01, tipRadius: 0.02 } }, "taper.tipRadius"],
      [{ ...CORD, release: { ...CORD.release, speed: 0 } }, "release.speed"],
      [{ ...CORD, release: { ...CORD.release, time: Number.MAX_VALUE } }, "release.time"],
    ] as const) {
      const result = prepareChainCrack(props);
      assert.ok(!result.success);
      assert.equal(result.axis, axis);
    }
  });

  test("refuses nonpositive geometry, inverted taper, and unrepresentable speeds", (): void => {
    const base = {
      length: 4,
      loopScale: 0.25,
      taper: { rootRadius: 0.02, tipRadius: 0.01 },
      release: { time: 0, speed: 3 },
    };
    assert.equal(prepareChainCrack({ ...base, length: 0 }).success, false);
    assert.equal(prepareChainCrack({ ...base, loopScale: -1 }).success, false);
    assert.equal(
      prepareChainCrack({ ...base, taper: { rootRadius: 0.01, tipRadius: 0.02 } }).success,
      false,
    );
    assert.equal(
      prepareChainCrack({ ...base, release: { time: 0, speed: 0 } }).success,
      false,
    );
  });
});
