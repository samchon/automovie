import type { AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A slack tie between two points: they are never farther apart than it is long,
 * and it does nothing while they are nearer.
 */
export interface IWearTie {
  /** The worn prop, which takes the tie with it when it comes off. */
  readonly prop: string;
  readonly from: IWearTie.IEnd;
  readonly to: IWearTie.IEnd;
  /** Metres. */
  readonly length: number;
  /** Film seconds, from the first bearing of the worn prop until it is taken off. */
  readonly start: number;
  readonly end: number;
}

export namespace IWearTie {
  /** A point that is fixed to a bone. */
  export interface IEnd {
    readonly performer: string;
    readonly bone: AutoMovieHumanoidBone;
    /** The point in the bone's frame. */
    readonly local: IAutoMovieVector3;
  }
}
