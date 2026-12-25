import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";

/**
 * The seconds in which some relation joins a frame of a body.
 *
 * A frame on a site is joined by a relation at that site, and one on a link by a relation
 * at any place of that link.
 */
export function takenTimes(
  { relations }: IAutoMovieStagedMotion,
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieMotionInterval[] {
  const asked = frameParts(frame);
  const joins = (one: IAutoMovieResolvedFrame): boolean =>
    frameParts(one).some((part) =>
      asked.some((wanted) => {
        if (
          part.type === "derived" || wanted.type === "derived" || part.body !== wanted.body
        )
          return false;
        if (wanted.site >= 0) return part.site === wanted.site;
        return part.type === "fixed" && wanted.type === "fixed" && part.link === wanted.link;
      }),
    );
  return relations.filter(({ a, b }) => joins(a) || joins(b)).map(
    ({ interval }) => interval,
  );
}
