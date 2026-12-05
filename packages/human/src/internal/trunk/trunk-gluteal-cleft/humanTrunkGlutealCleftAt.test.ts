import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE";
import { HUMAN_TRUNK_GLUTEAL_CLEFT_PULL } from "./HUMAN_TRUNK_GLUTEAL_CLEFT_PULL";
import { humanTrunkGlutealCleftAt } from "./humanTrunkGlutealCleftAt";

test("Gluteal cleft pulls its ring share of the back depth on the midline", () => {
  const [value, slope] = humanTrunkGlutealCleftAt(0, 100, [60, 90])(0);
  assert.ok(Math.abs(value - HUMAN_TRUNK_GLUTEAL_CLEFT_PULL * 100) < 1e-12);
  assert.ok(Math.abs(slope) < 1e-12);
});

test("Gluteal cleft decays up the trunk by its length and holds below the ring", () => {
  const at = (rise: number): number => humanTrunkGlutealCleftAt(rise, 100, [60, 90])(0)[0];
  assert.ok(Math.abs(at(HUMAN_TRUNK_GLUTEAL_CLEFT_DECAY) / at(0) - Math.exp(-1)) < 1e-12);
  assert.equal(at(-30), at(0));
});

test("Gluteal cleft is a Gaussian groove across, cut by its window", () => {
  const z: number = HUMAN_TRUNK_GLUTEAL_CLEFT_GROOVE;
  const groove = humanTrunkGlutealCleftAt(0, 100, [60, 90]);
  assert.ok(Math.abs(groove(z)[0] / groove(0)[0] - Math.exp(-1)) < 1e-12);
  assert.equal(groove(90)[0], 0);
  assert.equal(groove(120)[0], 0);
});
