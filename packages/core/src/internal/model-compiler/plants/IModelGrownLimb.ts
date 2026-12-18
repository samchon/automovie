import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One limb of a grown plant, in its part's frame. */
export interface IModelGrownLimb {
  /** Its identity, from the path of limbs that bear it. */
  readonly key: number;

  /** The identity of the limb it starts on, or `null` for the trunk. */
  readonly parent: number | null;

  /** Its level; the trunk's is 0. */
  readonly level: number;

  /** Flat sides around it. */
  readonly sides: number;

  /**
   * The identity of the limb a `fork` carries it on as, from its last ring with
   * the same sides, or `null` where it ends.
   */
  readonly next: number | null;

  /** Its rings from base to tip, evenly spaced as it grew. */
  readonly rings: readonly IModelGrownLimb.IRing[];
}
export namespace IModelGrownLimb {
  /** A place along a limb. */
  export interface IRing {
    /** Centre, metres. */
    readonly position: IAutoMovieVector3;

    /** Its `+Y` is the direction the limb grows in there. */
    readonly rotation: IAutoMovieQuaternion;

    /** Radius, metres. */
    readonly radius: number;
  }
}
