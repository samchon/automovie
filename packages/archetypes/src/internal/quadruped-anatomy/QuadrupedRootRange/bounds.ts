import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import { high as quadrupedPelvisHigh } from "../QuadrupedPelvis";

import type { IConstraint } from "./IConstraint";
import type { IBound } from "./IBound";
import { limbBounds } from "./limbBounds";
import { slack } from "./slack";
import { loaded } from "./loaded";

/**
 * Intersect the four limbs' bounds with the body floor, naming the binding
 * limbs.
 */
export function bounds(
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IConstraint>
  >,
  floorMinimum: number,
): IBound {
  const bound: IBound = { minimum: floorMinimum, maximum: Infinity };
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    const [low, high] = limbBounds(limb, constraints[limb]);
    // The planted hooves set the body's height and a swinging hoof adapts: the less a hoof bears, the less its reach caps the root.
    const capped: number = slack(high, constraints[limb]);
    if (low > bound.minimum) [bound.minimum, bound.lowest] = [low, limb];
    if (capped < bound.maximum)
      [bound.maximum, bound.highest] = [capped, limb];
  }
  // Both hips ride one pelvis: the hinds bound the root jointly, exactly while either bears, since one turn of the pelvis serves both.
  const left: IConstraint = constraints.leftHind;
  const right: IConstraint = constraints.rightHind;
  if (left.pelvis !== undefined && right.pelvis !== undefined) {
    const shared: number = slack(
      quadrupedPelvisHigh([
        { joint: left.pelvis, goal: left.goal, reach: left.reach },
        { joint: right.pelvis, goal: right.goal, reach: right.reach },
      ]),
      loaded(left) >= loaded(right) ? left : right,
    );
    if (shared < bound.maximum)
      [bound.maximum, bound.highest] = [
        shared,
        limbBounds("leftHind", left)[1] <= limbBounds("rightHind", right)[1]
          ? "leftHind"
          : "rightHind",
      ];
  }
  return bound;
}
