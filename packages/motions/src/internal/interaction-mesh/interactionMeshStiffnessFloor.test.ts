import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { INTERACTION_MESH_CONDITIONING_CURVATURE } from "./INTERACTION_MESH_CONDITIONING_CURVATURE";
import { INTERACTION_MESH_CONDITIONING_DISTANCE } from "./INTERACTION_MESH_CONDITIONING_DISTANCE";
import { interactionMeshStiffnessFloor } from "./interactionMeshStiffnessFloor";

/**
 * The IPC log barrier b(d) = -(d - d̂)² ln(d / d̂) (Li et al. 2020, eq. 6), whose
 * second derivative at the conditioning clearance scales the stiffness floor.
 */
function barrier(d: number, activation: number): number {
  return -((d - activation) ** 2) * Math.log(d / activation);
}

/** b'' by a central difference, independent of the closed form under test. */
function curvature(d: number, activation: number): number {
  const h: number = d * 1e-4;
  return (barrier(d + h, activation) - 2 * barrier(d, activation) + barrier(d - h, activation)) / (h * h);
}

describe("interactionMeshStiffnessFloor", () => {
  test("divides the scaled background by the barrier's curvature at the conditioning clearance", () => {
    for (const [extent, activation] of [
      [1, 1e-3],
      [2, 1e-4],
      [1e6, 1e-3],
    ] as const) {
      const d: number = Math.min(activation / 2, INTERACTION_MESH_CONDITIONING_DISTANCE * extent);
      const expected: number = (INTERACTION_MESH_CONDITIONING_CURVATURE * 3) / curvature(d, activation);
      const floor: number = interactionMeshStiffnessFloor(3, extent, activation);
      assert.ok(Math.abs(floor - expected) <= 1e-5 * Math.abs(expected), `${extent}:${activation}`);
      assert.ok(floor > 0);
    }
  });

  test("scales linearly with the background stiffness", () => {
    const one: number = interactionMeshStiffnessFloor(1, 1.5, 1e-3);
    assert.ok(Math.abs(interactionMeshStiffnessFloor(7, 1.5, 1e-3) - 7 * one) <= 1e-12 * 7 * one);
  });

  test("stops depending on the extent once the clearance reaches half the activation distance", () => {
    const activation: number = 1e-3;
    const cap: number = activation / 2 / INTERACTION_MESH_CONDITIONING_DISTANCE;
    assert.equal(interactionMeshStiffnessFloor(2, cap * 2, activation), interactionMeshStiffnessFloor(2, cap * 10, activation));
  });
});
