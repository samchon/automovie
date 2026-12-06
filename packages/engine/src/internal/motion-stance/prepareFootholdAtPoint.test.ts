import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFootholdAtPoint } from "./prepareFootholdAtPoint";

const sole = [{ x: -0.05, y: 0, z: -0.1 }, { x: 0.05, y: 0, z: -0.1 }, { x: 0.05, y: 0, z: 0.15 }, { x: -0.05, y: 0, z: 0.15 }];
const level = { height: (): number => 0, normal: () => ({ x: 0, y: 1, z: 0 }) };

function fitOn(props: object) {
  const prepared = prepareFootholdAtPoint({ heading: 0, sole, ground: level, ...props } as never);
  if (!prepared.success) throw new Error(prepared.fix);
  return prepared.value;
}

describe("prepareFootholdAtPoint", () => {
  test("refuses a sole of fewer than three points", () => {
    const refused = prepareFootholdAtPoint({ heading: 0, sole: sole.slice(0, 2), ground: level } as never);
    assert.deepEqual(refused.success === false && [refused.type, refused.value], ["sole", 2]);
  });
  test("admits a level site with zero gaps and no slope", () => {
    const fit = fitOn({})(2, 3);
    assert.ok(fit.success);
    if (!fit.success) return;
    assert.deepEqual(fit.value.position, { x: 2, y: 0, z: 3 });
    assert.equal(fit.value.slope, 0);
    assert.deepEqual(fit.value.gaps, [0, 0, 0, 0]);
    assert.equal(fit.value.slips, false);
  });
  test("refuses a missing or downward normal", () => {
    const fit = fitOn({ ground: { height: (): number => 0, normal: () => null } })(0, 0);
    assert.equal(fit.success === false && fit.type, "normal");
  });
  test("refuses a slope steeper than the limit and reads it in degrees", () => {
    const tilted = { height: (x: number): number => x, normal: () => ({ x: -1, y: 1, z: 0 }) };
    const fit = fitOn({ ground: tilted, slope: 30 })(0, 0);
    assert.deepEqual(fit.success === false && [fit.type, fit.value], ["slope", 45]);
    const steep = fitOn({ ground: tilted, slope: 50 })(0, 0);
    assert.ok(steep.success);
  });
  test("refuses a sole that floats above the clearance", () => {
    const step = { height: (_x: number, z: number): number => (z > 0.1 ? 0 : -0.5), normal: () => ({ x: 0, y: 1, z: 0 }) };
    const fit = fitOn({ ground: step })(0, 0);
    assert.equal(fit.success === false && fit.type, "gap");
  });
  test("keeps a sole length from taken points", () => {
    const fit = fitOn({ taken: [{ x: 0.1, y: 0, z: 0 }] })(0, 0);
    assert.deepEqual(fit.success === false && [fit.type, fit.value], ["taken", 0.1]);
    assert.ok(fitOn({ taken: [{ x: 0.3, y: 0, z: 0 }] })(0, 0).success);
  });
  test("slips when the tangential demand exceeds the friction", () => {
    const tilted = { height: (x: number): number => 0.5 * x, normal: () => ({ x: -0.5, y: 1, z: 0 }) };
    const slips = fitOn({ ground: tilted, friction: 0.4 })(0, 0);
    const holds = fitOn({ ground: tilted, friction: 0.6 })(0, 0);
    assert.ok(slips.success && slips.value.slips && Math.abs(slips.value.demand - 0.5) < 1e-15);
    assert.ok(holds.success && !holds.value.slips);
  });
  test("prefers the ground's joint sample over separate height and normal reads", () => {
    // Separate reads disagree with the sample only at the site itself: a height
    // of 9 there and no normal. The sole's other vertices read the level 1.
    const sampled = {
      height: (x: number, z: number): number => (x === 0 && z === 0 ? 9 : 1),
      normal: () => null,
      sample: () => ({ height: 1, normal: { x: 0, y: 2, z: 0 } }),
    };
    const fit = fitOn({ ground: sampled })(0, 0);
    assert.ok(fit.success && fit.value.position.y === 1);
  });
});
