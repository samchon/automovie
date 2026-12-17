import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";
import type { IQuadrupedRootRangeBound } from "./IQuadrupedRootRangeBound";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import type { IQuadrupedRootRangeRelaxed } from "./IQuadrupedRootRangeRelaxed";
import { boundsQuadrupedRootRange } from "./boundsQuadrupedRootRange";
import { intersectQuadrupedRootRange } from "./intersectQuadrupedRootRange";
import { limbBoundsQuadrupedRootRange } from "./limbBoundsQuadrupedRootRange";

/**
 * Intersect as `intersect` does, first unfolding a swinging limb that cannot
 * reach down to the common root.
 *
 * A swinging limb's carpus or hock fold is the gait's requested peak; folded,
 * its longest reach can fall short of a goal the planted limbs hold the root
 * too low for. Such a limb folds only as far as the root allows: the largest
 * fold not above its request whose upper bound meets the others' lower bound,
 * as a folding limb is checked by the trunk above it.
 *
 * @param constraints The four constraints, each with its requested fold.
 * @param floorMinimum The body floor's lowest root translation, metres.
 * @param reach A limb's radial reach at a fold, degrees.
 * @param margin The coordinate roundoff budget, metres: an unfolded limb
 *   keeps this much reach beyond the common root so the exact limb solve
 *   admits it.
 * @returns The interval and the constraints with any fold lowered.
 * @throws {RangeError} As intersect refuses when even unfolded limbs leave no
 *   common height.
 */
export function relaxQuadrupedRootRange(
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>
  >,
  floorMinimum: number,
  reach: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    fold: number,
  ) => IQuadrupedLimbRange,
  margin: number,
): IQuadrupedRootRangeRelaxed {
  const current: Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint> = {
    ...constraints,
  };
  for (
    let pass: number = 0;
    pass < AutoMovieArchetypeQuadrupedBody.LIMBS.length;
    pass++
  ) {
    const bound: IQuadrupedRootRangeBound = boundsQuadrupedRootRange(
      current,
      floorMinimum,
    );
    const limb: AutoMovieArchetypeQuadrupedBody.Limb | undefined =
      bound.highest;
    if (bound.minimum <= bound.maximum && bound.maximum !== -Infinity)
      return {
        range: { minimum: bound.minimum, maximum: bound.maximum },
        constraints: current,
      };
    if (limb === undefined) break;
    const requested: number = current[limb].fold ?? 0;
    if (requested <= 0) break;
    const swinging: AutoMovieArchetypeQuadrupedBody.Limb = limb;
    function at(fold: number): IQuadrupedRootRangeConstraint {
      return {
        ...current[swinging],
        fold,
        reach: reach(swinging, fold),
      };
    }
    let low: number = 0;
    let high: number = requested;
    if (limbBoundsQuadrupedRootRange(limb, at(0))[1] < bound.minimum + margin)
      high = 0;
    else
      for (let k: number = 0; k < 48; k++) {
        const middle: number = (low + high) / 2;
        if (
          limbBoundsQuadrupedRootRange(limb, at(middle))[1] >=
          bound.minimum + margin
        )
          low = middle;
        else high = middle;
      }
    current[limb] = at(high === 0 ? 0 : low);
  }
  return {
    range: intersectQuadrupedRootRange(current, floorMinimum),
    constraints: current,
  };
}
