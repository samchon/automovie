import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ITimingPieces } from "./ITimingPieces";

/** A pace whose whole course follows from its duration. */
export interface ITimingLaw {
  /** Least seconds that the law itself can have, 0 when any do. */
  readonly least: number;

  /** Greatest seconds that the law itself can have, or `null`. */
  readonly most: number | null;

  /** Duration at which the ramps need no change of speed, if one exists. */
  readonly steady?: number;

  /** Whether another duration is the same course at another scale of time. */
  readonly scales: boolean;

  /** Its course for any duration above 0. Outside of both it is the nearest one that goes only forward. */
  readonly draw: (
    duration: number,
  ) => ITimingPieces;

  /** The refusal of a duration above `most`. */
  readonly refuse: (duration: number) => IAutoMovieStagingResult<never>;
}
