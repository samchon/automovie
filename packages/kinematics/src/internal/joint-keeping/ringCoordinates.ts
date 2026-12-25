import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { movesLink } from "../frame-owners/movesLink";

/** Numbers of the coordinates that a loop closes: those that move one of its two links and not the other. */
export function ringCoordinates(
  rig: IAutoMovieResolvedRig,
  { a, b }: Pick<IAutoMovieResolvedRig.ILoop, "a" | "b">,
): readonly number[] {
  return [...rig.coordinates.keys()].filter(
    (one) => movesLink(rig, one, a.link) !== movesLink(rig, one, b.link),
  );
}
