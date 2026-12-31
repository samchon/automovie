import type { AutoMovieCompilerSide } from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

/** Units of solids with their movement, as a proof of distances takes them. */
export interface IPlacedUnits {
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

  /** Prove distances over `bodies`. */
  readonly prove: AutoMoviePhysicsClearanceProof.Prove;

  /** Number of each unit among the links in `bodies`. */
  readonly slots: readonly number[];

  /** Why a unit has no known way over the time, or `null`. */
  readonly missing: readonly (string | null)[];

  /** Seconds at which a place itself jumps, rising. Between two of them all bounds hold. */
  readonly breaks: Float64Array;

  /** Ordered knots of the placed curves, when the movement is given in pieces. */
  readonly knots?: Float64Array;

  /** Write the places of all links at one second, seen from one side of it. */
  readonly place: (
    second: number,
    side: AutoMovieCompilerSide,
    out: Float64Array,
  ) => void;

  /** Bound how far each link moves against its carrier between two seconds. */
  readonly vary: AutoMoviePhysicsClearanceProof.Vary;

  /** Bound how fast it does. Infinity where a rate jumps on the way. */
  readonly bend: AutoMoviePhysicsClearanceProof.Bend;

  /** Changing solids and surface-travel bounds for units driven by a form control. */
  readonly shapes?: AutoMoviePhysicsClearanceProof.IShapes;
}
