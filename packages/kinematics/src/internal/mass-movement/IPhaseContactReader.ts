import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/**
 * Reusable contact reader for one immutable `(phase, bodies)` group.
 *
 * Separates full moving-contact output (`readAt`, including fitted `moves` curves) from instant
 * support-contact output (`readInstant`, which omits `moves` whenever finding-freedom is proved)
 * while sharing phase topology, knots, and per-`(body, second, side)` kinematics across queries.
 */
export interface IPhaseContactReader {
  /** Read full moving contacts anchored at one second of the phase. */
  readonly readAt: (
    second: number,
  ) => IAutoMovieStagingResult<
    readonly AutoMovieKinematicsMassMovement.IContact[],
    readonly AutoMovieKinematicsMassMovement.IContact[]
  >;

  /** Read instant support contacts at one second of the phase, preserving all findings. */
  readonly readInstant: (
    second: number,
  ) => IAutoMovieStagingResult<
    readonly AutoMovieKinematicsMassSupport.IContact[],
    readonly AutoMovieKinematicsMassSupport.IContact[]
  >;
}
