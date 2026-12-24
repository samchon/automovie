import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IDeparting } from "./IDeparting";
import type { ITimed } from "./ITimed";
import { basesAt } from "./basesAt";
import { freedBy } from "./freedBy";
import { holdLocks } from "./holdLocks";
import { isRated } from "./isRated";
import { isRolled } from "./isRolled";
import { overlapInTime } from "./overlapInTime";
import { roomFollowers } from "./roomFollowers";
import { rootSections } from "./rootSections";
import { statementInterval } from "./statementInterval";

/**
 * List what of a body may leave its way so that some of its links get past something, the least first.
 *
 * First come the joints on the way to these links that move nothing which is held. Then the root is
 * shifted beside them, where nothing gives it a place, and the joints between it and what is held bring
 * that back. So a limb goes around an edge by itself, and the body leans only where that does not do.
 *
 * A coordinate that follows others, closes a loop, runs at a rate, rolls, is locked or is kept by its
 * base is none of them.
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
  const { staging, schedule: { seconds } } = timed;
  const { fixed, rig } = staging.bodies[body]!;
  const middle: number = (interval.start + interval.end) / 2;
  const isInside = ({ start, end }: IAutoMovieMotionInterval): boolean => start < interval.end &&
    interval.start < end;
  const freed: ReturnType<typeof freedBy> = freedBy(
    staging,
    basesAt(staging, seconds, middle),
  );
  const closed: ReadonlySet<number> = new Set([
    ...roomFollowers(rig).values(),
    ...holdLocks(timed, pieces).filter((one) => one.body === body && isInside(one.interval)).map((
      { coordinate },
    ) => coordinate),
    ...rig.couplings.flatMap((coupling) =>
      coupling.type === "loop" ? [...rig.coordinates.keys()].filter((one) => moves(one, coupling.a.link) !== moves(one, coupling.b.link)) : []),
  ]);
  const free: readonly number[] = [...rig.coordinates.keys()].filter((
    coordinate,
  ) => {
    const { least, link, most } = rig.coordinates[coordinate]!;
    return link > 0 && least < most && !closed.has(coordinate) && freed(body, coordinate) &&
      !isRated(timed, body, coordinate, middle) && !isRolled(timed, body, coordinate, middle);
  });

  // Whatever holds a link at some second inside holds it over all of the time, as the movement leads it.
  const tied: readonly number[] = [...new Set(staging.statements.flatMap((
    { statement, frames },
    number,
  ): readonly number[] => {
    if (
      statement.type !== "relation" && statement.type !== "goal" && statement.type !== "path"
    )
      return [];
    if (!isInside(statementInterval(staging, seconds, number))) return [];
    // A body that this one carries goes with it and ties it to nothing.
    if (
      pieces.some((one) => one.body !== body && one.holder === number && overlapInTime(one.interval, interval))
    )
      return [];
    const own: readonly number[] = frames.flatMap((frame) => (frame.type === "fixed" && frame.body === body ? [frame.link] : []));
    return own.length === frames.length ? [] : own;
  }))];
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

  /** Whether a coordinate moves a link. */
  function moves(coordinate: number, link: number): boolean {
    const { link: own } = rig.coordinates[coordinate]!;
    return own > 0 && own <= link && link <= rig.links[own]!.last;
  }
}
