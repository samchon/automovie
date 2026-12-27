import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassGroup } from "./IMassGroup";

/** Share of the tolerance that what lies behind the seen phases may move the mass by. */
const UNSEEN: number = 1 / 4;

/**
 * Count the phases that a mass has to see to go its way up to the second that is finished now.
 *
 * A mass over its supports is an upside-down pendulum. What a later support asks of it fades by
 * `exp(-w t)` with `w = sqrt(g / h)`, so after `ln(h / e) / w` a shift as long as its height moves it by
 * less than `e`. Two things do not fade. It goes evenly to the next place that is wanted, so that one
 * is seen too, and with it a state at the end. And it has to get down in time to what a later chain
 * allows, so the seen phases give it the time to come down by its whole height. The last one that is
 * seen bears the mass, because a flight aims at its landing.
 *
 * @param end The state that the mass has to reach at the end, or `null`.
 * @param tolerance Greatest error of a place, metres.
 */
export function countSeen(
  { phases, until }: Pick<IMassGroup, "phases" | "until">,
  { centre }: AutoMovieKinematicsMassMovement.IState,
  end: AutoMovieKinematicsMassMovement.IState | null,
  wishes: readonly AutoMovieKinematicsMassMovement.IWish[],
  gravity: IAutoMovieVector3,
  tolerance: number,
): number {
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const grounds: readonly number[] = phases.flatMap(({ contacts }) =>
    contacts.flatMap(({ at: { corners } }) =>
      corners.map((corner) => AutoMovieGeometryVector3.dot(corner, gravity)),
    ),
  );
  if (end || fall === 0 || grounds.length === 0) return phases.length;
  const height: number = (Math.max(...grounds) -
    AutoMovieGeometryVector3.dot(centre, gravity)) /
    fall;
  if (height <= UNSEEN * tolerance) return phases.length;
  const faded: number = until +
    Math.sqrt(height / fall) * AutoMovieGeometryMath.log(height / (UNSEEN * tolerance));
  const wished: number = Math.min(
    ...wishes.flatMap(({ second }) => (second >= faded ? [second] : [])),
  );
  const seen: number = wished < Infinity ? wished : faded;
  let lowered: number = 0;
  for (const [index, { interval, contacts }] of phases.entries()) {
    const seconds: number = interval.end - Math.max(interval.start, until);
    if (seconds <= 0) continue;
    lowered += (fall * seconds * seconds) / 6;
    if (interval.end >= seen && lowered >= height && contacts.length > 0)
      return index +
      1;
  }
  return phases.length;
}
