import {
  AutoMovieCoreSolidVector,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandJoints,
  IAutoMovieHumanHandMeasures,
} from "@automovie/interface";

import { HUMAN_ARM_BONES_STYLION_WRIST } from "../../arm/arm-bones/HUMAN_ARM_BONES_STYLION_WRIST";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";

/**
 * The knuckles and the thumb's base by the hand's anatomy
 * (`docs/anatomy/hand.md`): the third metacarpal's head stands
 * {@link WEB_HEIGHT} of the middle finger's web-to-tip length below the
 * webs the palm length reaches from stylion, which lies {@link STYLION}
 * behind the wrist centre, the centre of the section at the crease; the third
 * metacarpal is {@link THIRD_METACARPAL} of that reach; the bases stand level
 * across the hand, and each metacarpal reaches its measured share of the
 * third toward its finger's root. The thumb's carpometacarpal joint stands
 * halfway from the crease to the thumb's branch, at the trapezium
 * (convention), its metacarpal {@link METACARPALS}[0] of the third.
 *
 * @param crease Centre of the hand's section at the wrist crease.
 * @param hand Hand and palm lengths from stylion.
 * @param roots Each digit's root at its web, thumb first.
 */
export function humanHandJointsKnuckles(
  crease: AutoMovieVector3Tuple,
  hand: IAutoMovieHumanHandMeasures,
  roots: AutoMovieVector3Tuple[],
): IAutoMovieHumanHandJoints {
  const along: AutoMovieVector3Tuple = [...HUMAN_ARM_PRIOR_PRIOR.hand.along];
  const centre: AutoMovieVector3Tuple = crease;
  const reach: number =
    hand.palm -
      HUMAN_ARM_BONES_STYLION_WRIST -
      WEB_HEIGHT * (hand.length -
      hand.palm);
  const third: number = THIRD_METACARPAL * reach;
  const middle: AutoMovieVector3Tuple = roots[2]!;
  const toward: AutoMovieVector3Tuple = AutoMovieCoreVector3.normalizeTuple(
    AutoMovieCoreSolidVector.sub(middle, centre),
  );
  const head: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    centre,
    AutoMovieCoreSolidVector.scale(toward, reach),
  );
  const base: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
    head,
    AutoMovieCoreSolidVector.scale(toward, third),
  );
  const mcps: AutoMovieVector3Tuple[] = roots.map(
    (root: AutoMovieVector3Tuple, i: number): AutoMovieVector3Tuple => {
      if (i === 0) return [0, 0, 0];
      const offset: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
        root,
        middle,
      );
      const level: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
        offset,
        AutoMovieCoreSolidVector.scale(
          along,
          AutoMovieCoreSolidVector.dot(offset, along),
        ),
      );
      const own: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
        base,
        level,
      );
      return AutoMovieCoreSolidVector.add(
        own,
        AutoMovieCoreSolidVector.scale(
          AutoMovieCoreVector3.normalizeTuple(
            AutoMovieCoreSolidVector.sub(root, own),
          ),
          METACARPALS[i]! * third,
        ),
      );
    },
  );
  const cmc: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    AutoMovieCoreSolidVector.add(crease, roots[0]!),
    0.5,
  );
  mcps[0] = AutoMovieCoreSolidVector.add(
    cmc,
    AutoMovieCoreSolidVector.scale(
      AutoMovieCoreVector3.normalizeTuple(
        AutoMovieCoreSolidVector.sub(roots[0]!, cmc),
      ),
      METACARPALS[0]! * third,
    ),
  );
  return { cmc, mcps };
}

/**
 * The middle finger's web above its MCP joint as a share of its web-to-tip
 * length (Buryanov and Kotiuk 2010 Table III): the knuckle stands that far
 * below the webs the palm length reaches, so it never passes them.
 */
const WEB_HEIGHT: number = 0.1533;

/**
 * Third metacarpal over the wrist centre to its head (de Leva's MET3 and Reddy's CT, `docs/anatomy/hand.md`).
 */
const THIRD_METACARPAL: number = 0.774;

/**
 * Metacarpal lengths over the third, thumb to little (Reddy 2024, sexes
 * pooled; `docs/anatomy/hand.md`).
 */
const METACARPALS: readonly number[] = [0.711, 1.039, 1, 0.883, 0.797];
