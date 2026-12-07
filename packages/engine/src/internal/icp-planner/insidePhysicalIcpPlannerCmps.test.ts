import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { insidePhysicalIcpPlannerCmps } from "./insidePhysicalIcpPlannerCmps";

describe("insidePhysicalIcpPlannerCmps", () => {
  test("negates the inside part for the left foot only", () => {
    assert.deepEqual(insidePhysicalIcpPlannerCmps("left", { x: 0.1, y: 0.02 }), { x: 0.1, y: -0.02 });
    assert.deepEqual(insidePhysicalIcpPlannerCmps("right", { x: 0.1, y: 0.02 }), { x: 0.1, y: 0.02 });
  });
});
