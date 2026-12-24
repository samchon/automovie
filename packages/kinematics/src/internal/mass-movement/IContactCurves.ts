import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** What is known of the force of a contact over its phase, in world axes. */
export interface IContactCurves {
  /** Its stated share or force where that changes, or `null`. */
  readonly load: IAutoMovieStagedCurve | null;

  /** The times in which it slides. */
  readonly slid: readonly AutoMovieKinematicsMassMovement.ISlide[];

  /** What the axle behind it passes on, or `null` where nothing bounds that. */
  readonly passed: AutoMovieKinematicsMassMovement.IPass | null;
}
