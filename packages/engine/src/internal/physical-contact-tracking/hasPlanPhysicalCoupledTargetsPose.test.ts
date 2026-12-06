import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { PlanPhysicalCoupledTargetsPlan } from "./PlanPhysicalCoupledTargetsPlan";
import { hasPlanPhysicalCoupledTargetsPose } from "./hasPlanPhysicalCoupledTargetsPose";

describe("hasPlanPhysicalCoupledTargetsPose", () => {
  const actual = {
    hero: { arm: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  } as unknown as PlanPhysicalCoupledTargetsPlan["actual"];

  test("finds a bone pose of a body", () => {
    assert.equal(hasPlanPhysicalCoupledTargetsPose(actual, "hero", "arm"), true);
  });

  test("finds no pose for a missing body or bone", () => {
    assert.equal(hasPlanPhysicalCoupledTargetsPose(actual, "hero", "leg"), false);
    assert.equal(hasPlanPhysicalCoupledTargetsPose(actual, "villain", "arm"), false);
  });

  test("reads no inherited key as a body or a bone", () => {
    assert.equal(hasPlanPhysicalCoupledTargetsPose(actual, "toString", "arm"), false);
    assert.equal(hasPlanPhysicalCoupledTargetsPose(actual, "hero", "constructor"), false);
  });
});
