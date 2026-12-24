import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsClearanceMeasuring } from "@automovie/kinematics";

import type { IKeptGap } from "./IKeptGap";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { findDepartures } from "./findDepartures";
import { findingsOf } from "./findingsOf";
import { listPairs } from "./listPairs";
import { measureClearance } from "./measureClearance";
import { playMovement } from "./playMovement";

/**
 * Lead the bodies of a step around what they come too near to.
 *
 * All ways are laid on the movement as it was handed over, so none lies on an older one of the same
 * pair. The answer names every pair that is known by then. It ends, because the searches are counted.
 *
 * @param start The movement without any way around.
 * @param known Pairs that were too near before, and that keep what they were asked for.
 */
export function leadAround(
  timed: ITimed,
  start: IMovement,
  step: number,
  known: readonly IKeptGap[],
): IAutoMovieStagingResult<IMovement> {
  const look = (
    movement: IMovement,
    last: AutoMovieKinematicsClearanceMeasuring.ILast | null,
  ): AutoMovieKinematicsClearanceMeasuring.ILast => {
    const measured: ReturnType<typeof measureClearance> = measureClearance(
      timed,
      movement,
      step,
      last,
    );
    findingsOf(measured).forEach((finding) => timed.passes.tell(finding));
    return measured.value!;
  };
  const below: AutoMovieKinematicsClearanceMeasuring.ILast = look(start, null);
  let { gaps } = listPairs(timed, step, known, below.measured, false);
  let movement: IMovement = { ...start, gaps };
  for (let search: number = 1;; ++search) {
    const found: ReturnType<typeof findDepartures> = findDepartures(
      timed,
      start,
      gaps,
      below.measured,
    );
    findingsOf(found).forEach((finding) => timed.passes.tell(finding));
    const ways: readonly IAutoMovieResolvedPieces[] = found.value ?? [];
    if (ways.length === 0) return { success: true, value: movement };
    const played: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
      ...start,
      gaps,
      corrections: [...start.corrections, ...ways],
    });
    if (!played.success) return played;
    movement = played.value;
    if (search === SEARCHES) return played;
    const listed: ReturnType<typeof listPairs> = listPairs(
      timed,
      step,
      gaps,
      look(movement, below).measured,
      true,
    );
    if (!listed.grown) return played;
    ({ gaps } = listed);
  }
}

/** How often ways are searched. The second time asks for what the first ways have come near to. */
const SEARCHES: number = 2;
