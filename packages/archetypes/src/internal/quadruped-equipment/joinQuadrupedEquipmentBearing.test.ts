import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { joinQuadrupedEquipmentBearing } from "./joinQuadrupedEquipmentBearing";
import { prepareQuadrupedEquipmentPlan } from "./prepareQuadrupedEquipmentPlan";
import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";

function recording(): { plan: IQuadrupedEquipmentPlan; rods: string[] } {
  const rods: string[] = [];
  const plan: IQuadrupedEquipmentPlan = prepareQuadrupedEquipmentPlan("ox");
  const rod = plan.rod;
  plan.rod = (id, ...rest): void => {
    rods.push(id);
    rod(id, ...rest);
  };
  return { plan, rods };
}

describe("joinQuadrupedEquipmentBearing", (): void => {
  test("records a rod across a positive gap", (): void => {
    const { plan, rods } = recording();
    joinQuadrupedEquipmentBearing(plan, "join", 0.01, { x: 0, y: 1, z: 0 }, { x: 0, y: 1.2, z: 0 }, "#000000", 0);
    assert.deepEqual(rods, ["join"]);
  });

  test("records nothing between coincident axes", (): void => {
    const { plan, rods } = recording();
    joinQuadrupedEquipmentBearing(plan, "join", 0.01, { x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 0 }, "#000000", 0);
    assert.deepEqual(rods, []);
  });
});
