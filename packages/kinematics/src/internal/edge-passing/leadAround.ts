import type { IAutoMovieStagingResult } from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import type { IKeptGap } from "./IKeptGap";
import type { ILedAround } from "./ILedAround";
import { findDepartures } from "./findDepartures";
import { listPairs } from "./listPairs";
import { measureClearance } from "./measureClearance";

/**
 * Lead the bodies of a step around what they come too near to.
 *
 * All ways are laid on the movement as it was handed over, so none lies on an older one of the same
 * pair. They are searched once. What a way comes near to itself is found by the look at the whole
 * movement and told, or asked for by the one further round of the step. The answer names every pair
 * that is known by then.
 *
 * @param start The movement without any way around.
 * @param known Pairs that were too near before, and that keep what they were asked for.
 * @param last The last distances at the same staging and seconds, or `null`.
 */
export function leadAround(
  timed: ITimed,
  start: IMovement,
  step: number,
  known: readonly IKeptGap[],
  last: ILedAround["distances"],
): IAutoMovieStagingResult<ILedAround> {
  const below: ReturnType<typeof measureClearance> = measureClearance(
    timed,
    start,
    step,
    last,
  );
  findingsOf(below).forEach((finding) => timed.passes.tell(finding));
  const distances: NonNullable<ILedAround["distances"]> = below.value!;
  const { measured } = distances;
  const { gaps }: ReturnType<typeof listPairs> = listPairs(timed, known, distances, false);
  const ways: ReturnType<typeof findDepartures> = findDepartures(
    timed,
    start,
    gaps,
    measured,
  );
  findingsOf(ways).forEach((finding) => timed.passes.tell(finding));
  if (ways.value.length === 0)
    return { success: true, value: { movement: { ...start, gaps }, distances } };
  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...start,
    gaps,
    corrections: [...start.corrections, ...ways.value],
  });
  return played.success
    ? { ...played, value: { movement: played.value, distances } }
    : played;
}
