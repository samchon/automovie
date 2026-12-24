import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IContactCurves } from "./IContactCurves";

/**
 * A contact in level axes, and how it moves over its phase.
 *
 * In world axes a point `p` of it goes to `turns p + moves`. How it slides and what it passes on
 * at one second is known where it was placed at one, and else its curves alone.
 */
export interface ILevelContact
  extends AutoMovieKinematicsMassSupport.IContact, IContactCurves {
  /** Shift in world axes from its place at the begin of the phase, or `null` at rest. */
  readonly moves: IAutoMovieStagedCurve | null;

  /** Turn about the origin of the world, or `null` where it does not turn. */
  readonly turns: IAutoMovieStagedCurve | null;
}
