import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareChainCrack } from "./prepareChainCrack";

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
