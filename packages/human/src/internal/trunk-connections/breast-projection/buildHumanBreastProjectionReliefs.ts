import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanBreastProjectionPrepared } from "./IHumanBreastProjectionPrepared";

/**
 * Evaluate bilateral trunk chest-wall reliefs at projection scale ratio
 * `lambda` along the person's breast path direction `axis` (`Derived`).
 *
 * Returns an empty array when `lambda === 1`.
 */
export function buildHumanBreastProjectionReliefs(
  prepared: IHumanBreastProjectionPrepared,
  lambda: number,
  axis: AutoMovieVector3Tuple,
): IAutoMovieLoftRelief[] {
  if (lambda <= 0)
    throw new Error("breast projection scale ratio lambda must be positive");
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
