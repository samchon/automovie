import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IPasses } from "../leg-solving/IPasses";

/** What the additions and the draws of the manners lay over the stated movement. */
export interface IAddedLayer {
  /** These statements. */
  readonly statements: readonly IAutoMovieResolvedStatement[];

  /** The seconds of all moments, for which it was laid. */
  readonly seconds: Float64Array;

  /** The entries of the stated movement that they change or read, and all where one follows a measure. */
  readonly below: readonly IAutoMovieResolvedPieces[];

  /** The measures that additions follow, read from the movement below them. */
  readonly follows: readonly AutoMovieKinematicsMotionAddition.IFollowed[];

  /** The stated movement of each body that they change, with everything that they add. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** What each of them adds to each coordinate, over its own seconds alone. */
  readonly parts: readonly AutoMovieKinematicsMotionAddition.IPart[];

  /**
   * Greatest difference of two values of each coordinate that are one, for every body of the
   * staging. What is added within it asks for no work. Empty when nothing is added.
   */
  readonly tolerances: readonly Float64Array[];

  /** What they add to frames. The poses that follow are not in it. */
  readonly frames: readonly AutoMovieKinematicsMotionAddition.IFrame[];

  /**
   * What was laid otherwise than declared, at its place in the staging. It is told for the
   * movement that is played, and not each time a layer is made.
   */
  readonly findings: readonly IPasses.IFinding[];
}
