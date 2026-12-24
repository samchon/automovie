import type { IAutoMovieResolvedContact } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";

/** How the contacts of some bodies bear them at one second. */
export interface IBearing {
  /** The bodies with all that they carry, rising. */
  readonly bodies: Int32Array;

  /** What bears them, in the order of the loads of `support`. */
  readonly contacts: readonly IAutoMovieResolvedContact[];

  readonly support: AutoMovieKinematicsMassSupport.ISupport;
}
