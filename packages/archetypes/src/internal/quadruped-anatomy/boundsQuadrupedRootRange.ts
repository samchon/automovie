import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import type { IQuadrupedRootRangeBound } from "./IQuadrupedRootRangeBound";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import type { QuadrupedScapulaFore } from "./QuadrupedScapulaFore";
import { highQuadrupedPelvis as quadrupedPelvisHigh } from "./highQuadrupedPelvis";
import { limbBoundsQuadrupedRootRange } from "./limbBoundsQuadrupedRootRange";
import { loadedQuadrupedRootRange } from "./loadedQuadrupedRootRange";
import { quadrupedPelvisHip } from "./quadrupedPelvisHip";
import { slackQuadrupedRootRange } from "./slackQuadrupedRootRange";

/**
 * Intersect the limbs' fixed bounds with the body floor, naming the binding
 * limbs. A fore swing solved separately for longitude supplies no fixed
 * bound from its original position. Only a released hind swing can
 * shorten independently of the opposite planted hoof.
 */
export function boundsQuadrupedRootRange(
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>
  >,
  floorMinimum: number,
  freeFore?: ReadonlySet<QuadrupedScapulaFore>,
  shortenHinds: boolean = false,
): IQuadrupedRootRangeBound {
  const bound: IQuadrupedRootRangeBound = {
    minimum: floorMinimum,
    maximum: Infinity,
  };
  let leftCap: number = Infinity;
  let rightCap: number = Infinity;
  for (const limb of AutoMovieArchetypeQuadrupedBody.LIMBS) {
    if (
      (limb === "leftFore" ||
      limb === "rightFore") &&
      freeFore?.has(limb) === true
    )
      continue;
    const [low, high] = limbBoundsQuadrupedRootRange(limb, constraints[limb]);
    // The planted hooves set the body's height and a swinging hoof adapts: the less a hoof bears, the less its reach caps the root.
    const capped: number = slackQuadrupedRootRange(high, constraints[limb]);
    if (limb === "leftHind") leftCap = shortenHinds ? capped : high;
    if (limb === "rightHind") rightCap = shortenHinds ? capped : high;
    if (low > bound.minimum) [bound.minimum, bound.lowest] = [low, limb];
    if (capped < bound.maximum) [bound.maximum, bound.highest] = [capped, limb];
  }
  // Both hips ride one pelvis. If they reach at the current cap with no
  // turn, a shared turn cannot improve the four-limb intersection.
  const left: IQuadrupedRootRangeConstraint = constraints.leftHind;
  const right: IQuadrupedRootRangeConstraint = constraints.rightHind;
  if (left.pelvis !== undefined && right.pelvis !== undefined) {
    // Preserve the requested swing lift while exact support is feasible.
    // When a fore support needs the swing to shorten, allow only the
    // unloaded share of each individual hind to yield.
    const hips: IQuadrupedPelvisHip[] = [
      quadrupedPelvisHip(left, shortenHinds),
      quadrupedPelvisHip(right, shortenHinds),
    ];
    // If a single turn attains the tighter of the independent upper
    // bounds, it also attains the joint optimum. Interior optima of
    // incompatible hips still need the coupled search.
    const limit: number = Math.min(leftCap, rightCap, bound.maximum);
    const cap: number = quadrupedPelvisHigh(hips, limit);
    const shared: number = shortenHinds
      ? cap
      : slackQuadrupedRootRange(
          cap,
          loadedQuadrupedRootRange(left) >= loadedQuadrupedRootRange(right)
            ? left
            : right,
        );
    if (shared < bound.maximum)
      [bound.maximum, bound.highest] = [
        shared,
        leftCap <= rightCap
          ? "leftHind"
          : "rightHind",
      ];
  }
  return bound;
}
