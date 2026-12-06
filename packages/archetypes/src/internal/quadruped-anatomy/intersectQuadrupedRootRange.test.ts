import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { intersectQuadrupedRootRange } from "./intersectQuadrupedRootRange";

type Constraints = Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>;

/** A limb hanging from the root's level over a goal 0.9 m below. */
function limb(x: number, z: number): IQuadrupedRootRangeConstraint {
  return { attachment: { x, y: 0, z }, goal: { x, y: -0.9, z }, reach: { minimum: 0.1, maximum: 1 } };
}

function four(): Constraints {
  return { leftFore: limb(0.2, 0.5), rightFore: limb(-0.2, 0.5), leftHind: limb(0.2, -0.5), rightHind: limb(-0.2, -0.5) };
}

describe("intersectQuadrupedRootRange", (): void => {
  test("returns the common band of the limbs and the floor alone", (): void => {
    const range = intersectQuadrupedRootRange(four(), -2);
    assert.deepEqual(Object.keys(range).sort(), ["maximum", "minimum"]);
    assert.ok(Math.abs(range.minimum - -0.8) < 1e-15);
    assert.ok(Math.abs(range.maximum - 0.1) < 1e-15);
  });

  test("refuses a goal beyond its limb's reach", (): void => {
    const constraints: Constraints = four();
    constraints.rightFore = { ...constraints.rightFore, goal: { x: -0.2, y: -0.9, z: 1.6 } };
    assert.throws((): unknown => intersectQuadrupedRootRange(constraints, -2), /rightFore horizontal goal/);
  });

  test("refuses limbs and a floor with no common height", (): void => {
    assert.throws((): unknown => intersectQuadrupedRootRange(four(), 0.2), /no common root height/);
    const constraints: Constraints = four();
    constraints.leftHind = { ...constraints.leftHind, goal: { x: 0.2, y: -2, z: -0.5 } };
    assert.throws((): unknown => intersectQuadrupedRootRange(constraints, -3), /no common root height/);
  });
});
