import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { AutoMovieHumanF1BreastProjection } from "../../../generation/AutoMovieHumanF1BreastProjection";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * The trunk's reliefs at a person's projection.
 *
 * @param prepared The unit field.
 * @param lambda The projection's ratio to f1's.
 * @param axis The breast's path direction at the person, +Z side; the
 *   mirror's is its reflection.
 * @returns The two reliefs, or none at f1's projection.
 */
export function humanF1BreastProjectionReliefs(
  prepared: AutoMovieHumanF1BreastProjection.IPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief[] {
  if (lambda === 1) return [];
  const a: AutoMovieVector3Tuple = humanSegmentFrameUnit(axis);
  return prepared.nets.map(
    (net: IAutoMovieLoftRelief, k: number): IAutoMovieLoftRelief => ({
      ...net,
      axis: k === 0 ? [a[0], a[1], a[2]] : [a[0], a[1], -a[2]],
      heights: net.heights.map((h: number): number => h * (lambda - 1)),
    }),
  );
}
