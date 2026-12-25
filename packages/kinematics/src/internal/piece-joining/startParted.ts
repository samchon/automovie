import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedParted,
} from "@automovie/interface";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { velocityOfLink } from "../frame-moving/velocityOfLink";

/** The links that are off a body when it begins, as an earlier motion leaves them in the world. */
export function startParted(
  start: Pick<IAutoMovieResolvedBody.IStart, "loose"> | null,
): readonly IAutoMovieResolvedParted[] {
  const { parted = [], frames, velocities } = start?.loose ?? { parted: [] };
  if (frames === undefined) return [];
  return parted.map(
    (link): IAutoMovieResolvedParted => ({
      link,
      frame: frameOfLink(frames, link),
      velocity: velocities ? velocityOfLink(velocities, link) : null,
    }),
  );
}
