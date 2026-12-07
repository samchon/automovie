import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { HUMAN_FOOT_CREST_FOREFOOT_KNOTS } from "./HUMAN_FOOT_CREST_FOREFOOT_KNOTS";


/**
 * The crest's height over the floor at a place along the foot, in foot
 * lengths: the monotone cubic through the region's knots, which the web line
 * reads to move each cleft back by its margin radius.
 *
 * @returns The height by distance from the rearmost point, in foot lengths.
 */
export function humanFootCrestForefootPrepareDepth(): (a: number) => number {
  return humanMonotoneCubicPrepareInterpolate(
    HUMAN_FOOT_CREST_FOREFOOT_KNOTS.map((q: readonly [number, number, number]): [number, number] => [
      q[0],
      q[2],
    ]),
  );
}
