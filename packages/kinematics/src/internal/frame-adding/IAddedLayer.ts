import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { IWrittenAdditions } from "../motion-addition/IWrittenAdditions";
import type { IFollowedMeasure } from "./IFollowedMeasure";

/** What the additions and the draws of the manners lay over the stated movement. */
export interface IAddedLayer {
  /** Admitted bodies for a layer following only stated coordinates across a new clock allocation. */
  readonly sources?: IAutoMovieResolvedStaging["bodies"];

  /** The point where a followed measure had to read its original law. */
  readonly requestedSecond?: number;
  /** Precision of the movement that produced this layer. Absent on an empty initial layer. */
  readonly tolerance?: AutoMovieKinematicsMotionAddition.IProps["tolerance"];

  /** These statements. */
  readonly statements: readonly IAutoMovieResolvedStatement[];

  /** The seconds of all moments, for which it was laid. */
  readonly seconds: Float64Array;

  /** The entries of the stated movement whose joints they change or read. */
  readonly below: readonly IAutoMovieResolvedPieces[];

  /**
   * The entries on which the measures that they follow hang, each with its root. Absent, they
   * follow none that is read again.
   */
  readonly measured?: readonly IAutoMovieResolvedPieces[];

  /** Ordered intervals in which the measured roots follow their curves instead of resting. */
  readonly leads?: readonly IMovement.ILed[];

  /** What they were written from. Absent, nothing was written. */
  readonly written?: IWrittenAdditions;

  /** The measures that additions follow, read from the movement below them. */
  readonly follows: readonly IFollowedMeasure[];

  /** How far the factors that they take from these measures may be wrong. Absent, nothing was measured. */
  readonly factors?: readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[];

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
