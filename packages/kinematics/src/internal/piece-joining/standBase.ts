import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { layAdded } from "../frame-adding/layAdded";
import type { ITimed } from "../leg-solving/ITimed";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { layBase } from "../root-carrying/layBase";
import { standPieces } from "./standPieces";

/** The movement before any step when what is stated gives no place to a root: every body stands where it begins. */
export function standBase(
  timed: ITimed,
): Extract<ReturnType<typeof layBase>, { readonly success: true }>["value"] {
  const pieces: readonly IAutoMovieResolvedPieces[] = standPieces(
    timed.passes,
    timed.staging,
    timed.schedule.seconds,
  );
  return {
    stated: pieces,
    added: layAdded(timed, pieces, null),
    raised: [],
    moved: [],
    taken: [],
    runs: [],
    outside: EMPTY_OUTSIDE,
    pieces,
    slips: [],
  };
}
