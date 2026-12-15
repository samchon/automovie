import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRootRangeBound } from "./IQuadrupedRootRangeBound";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import type { IQuadrupedRootRangeRange } from "./IQuadrupedRootRangeRange";
import { boundsQuadrupedRootRange } from "./boundsQuadrupedRootRange";

/**
 * Intersect four-limb reach with one whole-body floor requirement.
 *
 * A hoof that bears less than a stance's load caps the root less, by its
 * unloaded share of the leg's reach (`IConstraint.load`); its limb then falls
 * short of its goal (`QuadrupedRidePose`).
 *
 * The proximal joint stays above its terminal target. For horizontal offset q
 * and radial interval [r,R], its vertical drop is exactly
 * [sqrt(max(0,r²-q²)), sqrt(R²-q²)]. Subtracting the neutral attachment
 * height from the goal height converts that drop into the shared root
 * translation.
 *
 * @param constraints All four attachments, terminal targets and
 *   fold-dependent reaches.
 * @param floorMinimum Lowest root translation clearing the non-limb body
 *   geometry, metres.
 * @returns The inclusive intersection; this operation does not select a
 *   trajectory.
 * @throws {RangeError} For an invalid reach band, horizontal overreach or
 *   incompatible whole-body constraints.
 */
export function intersectQuadrupedRootRange(
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>
  >,
  floorMinimum: number,
): IQuadrupedRootRangeRange {
  const bound: IQuadrupedRootRangeBound = boundsQuadrupedRootRange(
    constraints,
    floorMinimum,
  );
  if (bound.maximum === -Infinity && bound.highest !== undefined)
    throw new RangeError(
      `The ${bound.highest} horizontal goal exceeds its ${constraints[bound.highest].reach.maximum} m folded reach`,
    );
  if (bound.minimum > bound.maximum)
    throw new RangeError(
      `The four quadruped limbs and body floor have no common root height: [${bound.minimum}, ${bound.maximum}] m, the lower bound set by ${bound.lowest ?? "body floor"} and the upper by ${bound.highest ?? "none"}${bound.lowest === undefined ? "" : ` (${bound.lowest} goal ${JSON.stringify(constraints[bound.lowest].goal)} from ${JSON.stringify(constraints[bound.lowest].attachment)}, reach ${JSON.stringify(constraints[bound.lowest].reach)})`}${bound.highest === undefined ? "" : ` (${bound.highest} goal ${JSON.stringify(constraints[bound.highest].goal)} from ${JSON.stringify(constraints[bound.highest].attachment)}, reach ${JSON.stringify(constraints[bound.highest].reach)})`}`,
    );
  return { minimum: bound.minimum, maximum: bound.maximum };
}
