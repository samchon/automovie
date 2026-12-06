import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { HUMAN_FOOT_CREST_FOREFOOT_KNOTS } from "./HUMAN_FOOT_CREST_FOREFOOT_KNOTS";


/**
 * The crest's across place at a place along the foot, in foot breadths
 * from the forefoot's medial extreme: the monotone cubic through the
 * region's knots.
 *
 * @returns The across place by distance from the rearmost point, in foot lengths.
 */
export function humanFootCrestForefootPrepareAcross(): (a: number) => number {
  return humanMonotoneCubicPrepareInterpolate(
    HUMAN_FOOT_CREST_FOREFOOT_KNOTS.map((q: readonly [number, number, number]): [number, number] => [
      q[0],
      q[1],
    ]),
  );
}
