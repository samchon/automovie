import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { radiusSiegeStructure } from "./radiusSiegeStructure";
import { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";

/** An arm 6 m long and 2 m short, cocked down by `cocked` degrees and reaching 60 up. */
function arm(axleHeight: number, cocked: number) {
  return { axleHeight, armLength: 6, shortArm: 2, cocked, reach: 60 };
}

test("keeps the authored beam's section when the whole swing clears the floor", (): void => {
  assert.equal(radiusSiegeStructure(arm(10, 40), SIEGE_ARM_ESTIMATES), SIEGE_ARM_ESTIMATES.beam / 2);
});

test("thins the arm to the section whose cocked end rim just meets the floor", (): void => {
  // Cocked 41 degrees below a 4 m axle, the end's lower rim stands 4 - 6·sin 41° - r·cos 41° up.
  const cocked: number = (41 * Math.PI) / 180;
  const touching: number = (4 - 6 * Math.sin(cocked)) / Math.cos(cocked);
  assert.ok(touching < SIEGE_ARM_ESTIMATES.beam / 2);
  const radius: number = radiusSiegeStructure(arm(4, 41), SIEGE_ARM_ESTIMATES);
  assert.ok(radius < touching && touching - radius <= 1e-12, `${radius} is not just under ${touching}`);
});

test("refuses an arm whose centreline alone strikes the floor", (): void => {
  // 6·sin 42° = 4.015 m reaches below a 4 m axle.
  assert.throws(() => radiusSiegeStructure(arm(4, 42), SIEGE_ARM_ESTIMATES), RangeError);
});
