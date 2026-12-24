import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";

/** The movement of all bodies as far as it is worked out. */
export interface IMovement {
  /**
   * One entry for each body over its whole time: what its bases state and what was laid
   * between its targets. A root has curves here when a base states it or its mass moves
   * it.
   */
  readonly stated: readonly IAutoMovieResolvedPieces[];

  /**
   * Times in which a root follows its curves in `stated` although no base states them:
   * those of its mass, or of the way between its targets.
   */
  readonly led: readonly IMovement.ILed[];

  /**
   * What additions and the draws of manners lay over `stated`. They are never written into it, so
   * none counts twice.
   */
  readonly added: IAddedLayer;

  /**
   * What was solved, as differences from the movement without it, additions included. No two of one body share
   * a coordinate at one time. An entry has either a root or coordinates.
   */
  readonly corrections: readonly IAutoMovieResolvedPieces[];

  /** The movements of the common masses. */
  readonly masses: readonly IAutoMovieResolvedMass[];

  /**
   * The movement as it is played, with a place for each root at every second. The entries
   * of one body follow each other, a new one where its holder changes.
   */
  readonly pieces: readonly IAutoMovieResolvedPieces[];
}
export namespace IMovement {
  /** A time in which the root of one body follows its own curves. */
  export interface ILed {
    /** Number of the body. */
    readonly body: number;

    /** Its seconds. */
    readonly interval: IAutoMovieMotionInterval;
  }
}
