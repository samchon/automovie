import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";

/** What a contact without a joint to the root settles of a common mass, in level axes. */
export interface IMassLed {
  /** Unit level directions along which it settles the level way, at right angles to each other. */
  readonly level: readonly IAutoMovieVector3[];

  /**
   * A direction along which it settles the place, with an upright part, or `null` where it leaves the
   * height free. Once the level way is known, the place along it gives the height.
   */
  readonly upright: IAutoMovieVector3 | null;

  /** The way that it gives the mass. Only its part along these directions counts. */
  readonly read: (second: number, side: AutoMovieCompilerSide) => IMassPoint;
}
