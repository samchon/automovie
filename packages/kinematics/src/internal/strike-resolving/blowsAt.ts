import type { IAutoMovieResolvedPieces, IAutoMovieResolvedPose } from "@automovie/interface";

import { prepareGapReader } from "../contact-resting/prepareGapReader";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { strikesOf } from "./strikesOf";

/**
 * List the two bodies of each impact at a second that no relation brings about.
 *
 * Two bodies that a relation holds together there come to one speed by that relation. Any others part
 * again, so each comes with the speed of its own movement.
 *
 * A world or derived goal names no opposing surface. As in arrivesAt, the law alone cannot
 * make it a strike. Read the selected surfaces in the solved pose before separating the rates.
 *
 * @param active Numbers of the statements that are in force at the second.
 */
export function blowsAt(
  timed: ITimed,
  active: readonly number[],
  second: number,
  pieces: readonly IAutoMovieResolvedPieces[],
  solved: IAutoMovieResolvedPose,
): readonly (readonly [number, number])[] {
  const { statements } = timed.staging;
  let gap: ReturnType<typeof prepareGapReader> | undefined;
  const blows: readonly (readonly [number, number])[] = active
    .filter((number) => statements[number]!.statement.type !== "relation")
    .flatMap((number) => strikesOf(timed, number))
    .filter((strike) => strike.second === second)
    .filter(({ kind, a, b, meeting }) => {
      if (kind !== "goal" || b.frame !== null) return true;
      gap ??= prepareGapReader(timed, pieces);
      const side = [a.body, b.body].some((body) =>
        timed.schedule.seconds[timed.staging.bodies[body]!.from] === second) ? "right" : "left";
      const near = gap(a, b, second, side, meeting, solved);
      return near !== null && near.distance <= timed.staging.staging.tolerance.distance;
    })
    .map(({ a, b }) => [a.body, b.body]);
  if (blows.length === 0) return blows;
  const joined: readonly (readonly (number | undefined)[])[] = active
    .map((number) => statements[number]!)
    .filter(({ statement }) => statement.type === "relation")
    .map(({ frames }) => frames.slice(0, 2).map((frame) => rigidFrame(frame)?.body));
  return blows.filter((pair) => !joined.some((ends) => pair.every((body) => ends.includes(body))));
}
