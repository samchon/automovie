import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { movesLink } from "../frame-owners/movesLink";
import { tiedLinks } from "../frame-owners/tiedLinks";
import { freeCoordinates } from "../joint-keeping/freeCoordinates";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import type { IDeparting } from "./IDeparting";

/**
 * List what of a body may leave its way so that some of its links get past something, the least first.
 *
 * First come the joints on the way to these links that move nothing which is held. Then the root is
 * shifted beside them, where nothing gives it a place, and the joints between it and what is held bring
 * that back. So a limb goes around an edge by itself, and the body leans only where that does not do.
 *
 * @param links Numbers of the links that are in the way.
 */
export function listDeparting(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  links: readonly number[],
  interval: IAutoMovieMotionInterval,
): readonly IDeparting[] {
  const { fixed, rig } = timed.staging.bodies[body]!;
  const isInside = ({ start, end }: IAutoMovieMotionInterval): boolean => start < interval.end &&
    interval.start < end;
  const moves = (coordinate: number, link: number): boolean =>
    movesLink(rig, coordinate, link);
  const free: readonly number[] = freeCoordinates(
    timed,
    pieces,
    body,
    interval,
  );

  // Whatever holds a link at some second inside holds it over all of the time, as the movement leads it.
  const tied: readonly number[] = [
    ...new Set(
      tiedLinks(timed, pieces, body, interval).filter((one) => isInside(one.interval)).map(
        ({ link }) => link,
      ),
    ),
  ];
  const isHeld = (coordinate: number): boolean => tied.some((link) =>
    moves(coordinate, link),
  );
  const coordinates: readonly number[] = free.filter(
    (coordinate) => !isHeld(coordinate) && links.some((link) => moves(coordinate, link)),
  );
  const whole: IAutoMovieResolvedPieces | undefined = pieces.find(
    (one) => one.body === body && one.interval.start <= interval.start && interval.end <= one.interval.end,
  );
  const isOpen: boolean =
    !fixed && whole !== undefined && !tied.includes(0) &&
    rootSections(timed, true).filter((one) => one.body === body && isInside(one.interval)).every((
      { by },
    ) => by === "rest");
  const holder: number = whole?.holder ?? -1;
  return [
    ...(coordinates.length > 0 ? [{ body, interval, coordinates, holder, root: false, tied: [], follow: [] }] : []),
    ...(isOpen ? [{ body, interval, coordinates, holder, root: true, tied, follow: free.filter(isHeld) }] : []),
  ];
}
