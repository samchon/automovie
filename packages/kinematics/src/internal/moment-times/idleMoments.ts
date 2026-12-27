import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import { waitingMoments } from "./waitingMoments";

/**
 * Undecided moments that serve only statements which are called off.
 *
 * An instant stands outside the statements that name it, so calling them off leaves it behind.
 * Nobody needs it any more once all of them are called off, nor what only waits for it. A moment
 * that another statement names stays needed, and so does one that calls something off.
 *
 * @param seconds Second of each moment that is decided, `null` for one to be found.
 * @param isCalled Whether a moment that calls something off comes.
 */
export function idleMoments(
  { readers }: Pick<AutoMovieKinematicsMomentTimes.IProps, "readers">,
  ground: IMomentGround,
  seconds: readonly (number | null)[],
  isCalled: (cut: number) => boolean,
): ReadonlySet<number> {
  const needed: Set<number> = new Set();
  const named: Set<number> = new Set();
  for (const { moments, cuts } of readers ?? []) {
    const into: Set<number> = cuts.some(isCalled) ? named : needed;
    for (const moment of moments) into.add(moment);
    for (const cut of cuts) needed.add(cut);
  }
  const isOpen = (moment: number): boolean =>
    moment > 1 && seconds[moment] === null && !needed.has(moment);
  const first: readonly number[] = [...named].filter(isOpen);
  if (first.length === 0) return new Set();
  // A needed moment counts as decided, so what waits for it alone stays needed.
  return waitingMoments(
    ground,
    seconds.map((second: number | null, moment: number): number | null =>
      isOpen(moment) ? null : (second ?? 0),
    ),
    first,
  );
}
