import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { relaxQuadrupedRootRange } from "./relaxQuadrupedRootRange";

type Constraints = Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>;

/** Each degree of fold shortens the reach by a centimetre. */
function reach(_limb: AutoMovieArchetypeQuadrupedBody.Limb, fold: number): IQuadrupedLimbRange {
  return { minimum: 0.1, maximum: 1 - fold / 100 };
}

/** Planted limbs over goals 0.9 m below hold the root in [-0.8, 0.1]. */
function four(swing: number, fold: number): Constraints {
  function limb(x: number, z: number, goal: number, bend: number): IQuadrupedRootRangeConstraint {
    return { attachment: { x, y: 0, z }, goal: { x, y: goal, z }, reach: reach("leftFore", bend), fold: bend };
  }
  return {
    leftFore: limb(0.2, 0.5, -0.9, 0),
    rightFore: limb(-0.2, 0.5, swing, fold),
    leftHind: limb(0.2, -0.5, -0.9, 0),
    rightHind: limb(-0.2, -0.5, -0.9, 0),
  };
}

describe("relaxQuadrupedRootRange", (): void => {
  test("keeps every fold when the limbs already share a height", (): void => {
    const constraints: Constraints = four(-0.5, 50);
    const relaxed = relaxQuadrupedRootRange(constraints, -2, reach, 0);
    assert.deepEqual(relaxed.constraints, constraints);
    // The swing's inner reach holds the root 0.1 m above its goal.
    assert.ok(Math.abs(relaxed.range.minimum - -0.4) < 1e-15);
    assert.ok(Math.abs(relaxed.range.maximum - 0) < 1e-15);
  });

  test("unfolds a swinging limb only until its reach meets the others' floor plus the margin", (): void => {
    // Folded 50°, the swing's 0.5 m reach caps the root at -1.0, below -0.8;
    // at fold f its cap is -0.5 - f / 100, which meets -0.8 + m at f = 30 - 100 m.
    for (const margin of [0, 0.001]) {
      const relaxed = relaxQuadrupedRootRange(four(-1.5, 50), -2, reach, margin);
      const fold: number = relaxed.constraints.rightFore.fold ?? Number.NaN;
      assert.ok(Math.abs(fold - (30 - 100 * margin)) < 1e-9, `${margin}`);
      assert.ok(Math.abs(relaxed.constraints.rightFore.reach.maximum - (1 - fold / 100)) < 1e-15);
      assert.ok(relaxed.range.minimum <= relaxed.range.maximum);
      assert.equal(relaxed.constraints.leftFore.fold, 0);
    }
  });

  test("straightens a limb that cannot reach even unfolded and refuses the range", (): void => {
    assert.throws((): unknown => relaxQuadrupedRootRange(four(-2.5, 50), -2, reach, 0), RangeError);
  });
});
