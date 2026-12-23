import type { IAutoMovieMotionInterval } from "../../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieResolvedRig } from "../resolved/IAutoMovieResolvedRig";
import type { IAutoMovieStagedLoose } from "./IAutoMovieStagedLoose";
import type { IAutoMovieStagedPlacement } from "./IAutoMovieStagedPlacement";

/** One body of a compiled motion. */
export interface IAutoMovieStagedBody {
  /** Id in the staging. */
  readonly id: string;

  /** Its rig with everything that a player reads. */
  readonly rig: IAutoMovieResolvedRig;

  /** When it exists. Outside these seconds it has no state. */
  readonly exists: readonly IAutoMovieMotionInterval[];

  /**
   * The curve of each coordinate, by its number in the rig. -1 keeps the rest
   * value for the whole motion.
   */
  readonly coordinates: Int32Array;

  /**
   * The curve that is added to each coordinate where it leaves its base, by its
   * number in the rig. -1 adds nothing.
   */
  readonly corrections: Int32Array;

  /**
   * What places its root, by interval. The intervals follow each other without
   * a gap over the time in which it exists.
   */
  readonly placements: readonly IAutoMovieStagedPlacement[];

  /** The stored states of its loose parts. */
  readonly loose: readonly IAutoMovieStagedLoose[];
}
