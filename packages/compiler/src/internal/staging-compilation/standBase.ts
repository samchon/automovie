import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import type { ITimed } from "./ITimed";
import { layAdded } from "./layAdded";
import type { layBase } from "./layBase";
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
