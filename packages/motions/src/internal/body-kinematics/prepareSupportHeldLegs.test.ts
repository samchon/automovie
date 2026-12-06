import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareSupportHeldLegs } from "./prepareSupportHeldLegs";

describe("prepareSupportHeldLegs", async () => {
  const body = await humanFixtureBody("m-average");
  const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  type Frames = Parameters<typeof prepareSupportHeldLegs>[1];
  const held = (...limbs: string[]): Frames => limbs.map((limb) => ({ limb: { limb } })) as unknown as Frames;

  test("reads nothing when the interval holds no leg", () => {
    assert.equal(prepareSupportHeldLegs(body, []), null);
    assert.equal(prepareSupportHeldLegs(body, held("leftArm")), null);
  });

  test("seeds only the held legs", () => {
    const left = prepareSupportHeldLegs(body, held("leftLeg"))!;
    assert.deepEqual(Object.keys(left.seeds(standing)), ["leftLeg"]);
    const both = prepareSupportHeldLegs(body, held("leftLeg", "rightLeg"))!;
    assert.deepEqual(Object.keys(both.seeds(standing)).sort(), ["leftLeg", "rightLeg"]);
  });

  test("finds the standing legs' lowest collider at the floor", () => {
    const both = prepareSupportHeldLegs(body, held("leftLeg", "rightLeg"))!;
    const lowest = both.lowest(standing, both.seeds(standing));
    assert.ok(Math.abs(lowest) < 0.03);
  });

  test("carries each held leg's swivel between two seeds", () => {
    const both = prepareSupportHeldLegs(body, held("leftLeg", "rightLeg"))!;
    const seeds = both.seeds(standing);
    assert.deepEqual(Object.keys(both.prepareBetween(seeds, seeds)(0.5)).sort(), ["leftLeg", "rightLeg"]);
  });
});
