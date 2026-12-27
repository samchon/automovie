import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { layRolling } from "../contact-resting/layRolling";
import { keepLocks } from "../joint-keeping/keepLocks";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import { standParted } from "../piece-joining/standParted";
import { carryRoots } from "./carryRoots";
import { layStated } from "./layStated";

/**
 * Lay what is stated: bases, ways, and the places of what rests or is held.
 *
 * What is locked stands before anything hangs on it.
 *
 * A lock or a rolling part that cannot be laid is told and left out, and everything else is laid
 * without it. Only roots without any place leave no movement.
 */
export function layBase(timed: ITimed): IAutoMovieStagingResult<ILaidBase> {
  const { stated, added }: Pick<IMovement, "stated" | "added"> = layStated(
    timed,
  );
  const whole: readonly IAutoMovieResolvedPieces[] = overlayAdded(
    stated,
    added,
    timed,
  );
  const carried: IAutoMovieStagingResult<IMadeMovement.ICarried> = carryRoots(
    timed,
    standParted(
      timed.staging,
      valueOrBefore(timed.passes, [], keepLocks(timed, whole), whole),
    ),
    [],
  );
  if (!carried.success) return carried;
  const rolled = valueOrBefore<
    Pick<IMadeMovement.IRolled, "pieces" | "findings">
  >(timed.passes, [], layRolling(timed, carried.value.pieces, timed.rolling), {
    pieces: carried.value.pieces,
    findings: [],
  });
  return {
    success: true,
    value: {
      stated,
      added,
      raised: [],
      moved: [],
      taken: [],
      runs: [],
      outside: EMPTY_OUTSIDE,
      pieces: rolled.pieces,
      slips: rolled.findings,
    },
  };
}

/** The movement before anything is led to a target or solved. */
type ILaidBase = Pick<IMovement, "stated" | "added" | "raised" | "moved" | "taken" | "runs" | "outside" | "pieces" | "slips">;
