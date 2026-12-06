import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { boundsQuadrupedRootRange } from "./boundsQuadrupedRootRange";
import { highQuadrupedPelvis } from "./highQuadrupedPelvis";
import { limbBoundsQuadrupedRootRange } from "./limbBoundsQuadrupedRootRange";

type Constraints = Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>;

/** A limb hanging from the root's level over a goal straight below. */
function limb(x: number, z: number, goal: number, maximum: number): IQuadrupedRootRangeConstraint {
  return { attachment: { x, y: 0, z }, goal: { x, y: goal, z }, reach: { minimum: 0.1, maximum } };
}

/** Each limb's band is [goal + 0.1, goal + maximum]: [-0.8, 0.1] but where stated. */
function four(): Constraints {
  return {
    leftFore: limb(0.2, 0.5, -0.9, 1),
    rightFore: limb(-0.2, 0.5, -0.9, 1),
    leftHind: limb(0.2, -0.5, -0.9, 0.95),
    rightHind: limb(-0.2, -0.5, -0.7, 1),
  };
}

describe("boundsQuadrupedRootRange", (): void => {
  test("intersects the limbs' bands and names the binding limbs", (): void => {
    const bound = boundsQuadrupedRootRange(four(), -2);
    assert.ok(Math.abs(bound.minimum - -0.6) < 1e-15);
    assert.ok(Math.abs(bound.maximum - 0.05) < 1e-15);
    assert.equal(bound.lowest, "rightHind");
    assert.equal(bound.highest, "leftHind");
  });

  test("lets the body floor set the lower bound with no limb named", (): void => {
    const bound = boundsQuadrupedRootRange(four(), -0.5);
    assert.equal(bound.minimum, -0.5);
    assert.equal(bound.lowest, undefined);
  });

  test("relaxes an unloaded hoof's cap by its unloaded share of the reach", (): void => {
    const constraints: Constraints = four();
    constraints.leftHind = { ...constraints.leftHind, load: 0.5 };
    const bound = boundsQuadrupedRootRange(constraints, -2);
    assert.ok(Math.abs(bound.maximum - 0.1) < 1e-15);
    assert.equal(bound.highest, "leftFore");
  });

  test("bounds both hinds jointly when they share one pelvis", (): void => {
    const constraints: Constraints = four();
    const hips = (["leftHind", "rightHind"] as const).map((side) => {
      const hind: IQuadrupedRootRangeConstraint = constraints[side];
      const joint = { pivot: { x: hind.attachment.x, y: 0.4, z: -0.6 }, glenoid: hind.attachment };
      const goal = { ...hind.goal, z: hind.goal.z + 0.6 };
      constraints[side] = { ...hind, goal, pelvis: joint };
      return { joint, goal, reach: hind.reach };
    });
    const shared: number = highQuadrupedPelvis(hips);
    const bound = boundsQuadrupedRootRange(constraints, -2);
    const own: number = Math.min(
      limbBoundsQuadrupedRootRange("leftHind", constraints.leftHind)[1],
      limbBoundsQuadrupedRootRange("rightHind", constraints.rightHind)[1],
    );
    const fore: number = limbBoundsQuadrupedRootRange("leftFore", constraints.leftFore)[1];
    assert.equal(bound.maximum, Math.min(fore, own, shared));
    assert.ok(bound.highest === "leftHind" || bound.highest === "rightHind");
  });
});
