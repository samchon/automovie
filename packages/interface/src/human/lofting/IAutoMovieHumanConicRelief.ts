import type { IAutoMovieHumanConicReliefDirect } from "./IAutoMovieHumanConicReliefDirect";
import type { IAutoMovieHumanConicReliefLegacyDirect } from "./IAutoMovieHumanConicReliefLegacyDirect";
import type { IAutoMovieHumanConicReliefLegacyReflected } from "./IAutoMovieHumanConicReliefLegacyReflected";
import type { IAutoMovieHumanConicReliefReflected } from "./IAutoMovieHumanConicReliefReflected";

/**
 * Named reflected relief nets whose phase window and directions belong to the
 * reflected instance. Human's `AutoMovieHumanConicRelief` builds and admits
 * them.
 */
export namespace IAutoMovieHumanConicRelief {
  /** One named relief net: given directly or reflected from its twin. */
  export type IEntry =
    | IAutoMovieHumanConicReliefDirect
    | IAutoMovieHumanConicReliefReflected;

  /** One relief net saved before the `type` tag, read by its fields. */
  export type ILegacyEntry =
    | IAutoMovieHumanConicReliefLegacyDirect
    | IAutoMovieHumanConicReliefLegacyReflected;

  /** An increasing phase range, radians. */
  export interface IPhaseRange {
    /** Phase where the range begins, radians. */
    start: number;

    /** Phase where the range ends, radians; greater than `start`. */
    end: number;
  }

  /** A net stored as the reflection of an earlier one of its family's list. */
  export interface ITwin {
    /** The twin's own name. */
    name: string;

    /** The name of the net it reflects, which stands before it in the list. */
    twin: string;

    /** The twin's own phase window, radians. */
    phases: IPhaseRange;

    /** The twin's own unit direction of height. */
    axis: [number, number, number];

    /**
     * The twin's own turning direction; present exactly when the original has
     * one.
     */
    turn?: [number, number, number];
  }
}
