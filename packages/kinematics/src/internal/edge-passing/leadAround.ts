import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import type { IKeptGap } from "./IKeptGap";
import type { ILedAround } from "./ILedAround";
import { findDepartures } from "./findDepartures";
import { groupBreaches } from "./groupBreaches";
import { listPairs } from "./listPairs";
import { measureClearance } from "./measureClearance";

/**
 * Lead the bodies of a step around what they come too near to.
 *
 * All ways are laid on the movement as it was handed over, so none lies on an older one of the same
 * pair. Where only a correction has brought a pair near, its way is searched on the movement that was read
 * then, and laid here as the same difference. They are searched once. What a way comes near to itself is found by the look at the whole
 * movement and told, or asked for by the one further round of the step. The answer names every pair
 * that is known by then.
 *
 * @param start The movement without any way around.
 * @param known Pairs that were too near before, and that keep what they were asked for.
 * @param last The last distances at the same staging, or `null`.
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
  const { gaps }: ReturnType<typeof listPairs> = listPairs(
    timed,
    known,
    distances,
    false,
  );
  const ways: IAutoMovieResolvedPieces[] = [];
  for (const [look, breaches] of groupBreaches(gaps, distances)) {
    const found: ReturnType<typeof findDepartures> = findDepartures(
      timed,
      look,
      breaches,
    );
    findingsOf(found).forEach((finding) => timed.passes.tell(finding));
    ways.push(...found.value);
  }
  if (ways.length === 0)
    return { success: true, value: { movement: { ...start, gaps }, distances } };
  const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...start,
    gaps,
    corrections: [...start.corrections, ...ways],
  });
  return played.success
    ? { ...played, value: { movement: played.value, distances } }
    : played;
}
