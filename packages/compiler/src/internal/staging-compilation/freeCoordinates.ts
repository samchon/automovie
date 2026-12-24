import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { ITimed } from "./ITimed";
import { basesAt } from "./basesAt";
import { freedBy } from "./freedBy";
import { holdLocks } from "./holdLocks";
import { isRated } from "./isRated";
import { isRolled } from "./isRolled";
import { movesLink } from "./movesLink";
import { roomFollowers } from "./roomFollowers";
import { secondsWithin } from "./secondsWithin";

/**
 * List the coordinates of a body that a pose may choose over all of a time, rising.
 *
 * One that follows others, closes a loop, runs at a rate, rolls, is locked or is kept by its base
 * during any part of that time is none of them. These change at moments alone, so one second between
 * each two of them tells it.
 */
export function freeCoordinates(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  interval: IAutoMovieMotionInterval,
): readonly number[] {
  const { staging, schedule: { seconds } } = timed;
  const { rig } = staging.bodies[body]!;
  const closed: ReadonlySet<number> = new Set([
    ...roomFollowers(rig).values(),
    ...holdLocks(timed, pieces).filter(
      (one) => one.body === body && one.interval.start < interval.end && interval.start < one.interval.end,
    ).map(({ coordinate }) => coordinate),
    ...rig.couplings.flatMap((coupling) =>
      coupling.type === "loop"
        ? [...rig.coordinates.keys()].filter(
            (one) => movesLink(rig, one, coupling.a.link) !== movesLink(rig, one, coupling.b.link),
          )
        : []),
  ]);
  const borders: readonly number[] = secondsWithin(interval, seconds);
  const middles: readonly number[] = borders.length === 1
    ? borders
    : borders.slice(1).map((second, index) => (borders[index]! + second) / 2);
  const freed: readonly ReturnType<typeof freedBy>[] = middles.map((second) =>
    freedBy(staging, basesAt(staging, seconds, second)),
  );
  return [...rig.coordinates.keys()].filter((coordinate) => {
    const { least, link, most } = rig.coordinates[coordinate]!;
    return link > 0 && least < most && !closed.has(coordinate) &&
      freed.every((isFreed) => isFreed(body, coordinate)) &&
      middles.every(
        (second) => !isRated(timed, body, coordinate, second) && !isRolled(timed, body, coordinate, second),
      );
  });
}
