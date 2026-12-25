import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { curveKnots } from "./curveKnots";

/** The knots inside an interval of all links of a body that come off, and the seconds at which they do. */
export function partedKnots(
  motion: IAutoMovieStagedMotion,
  { parted }: IAutoMovieStagedBody,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  return (parted ?? []).flatMap(({ interval: { start }, place, attitude }) => [
    start,
    ...curveKnots(motion.curves[place]!, interval),
    ...curveKnots(motion.curves[attitude]!, interval),
  ]);
}
