import type { IAutoMovieVector3 } from "@automovie/interface";

/** The mass of a walking body, in the frame of its root at rest. */
export interface IWalkMass {
  /** The centre of the whole body. */
  readonly centre: IAutoMovieVector3;
  /** How far the centre follows an ankle that moves alone. */
  readonly leg: number;
  /** Each leg's segments, as shares of the body's mass. */
  readonly thigh: IWalkMass.ISegment;
  readonly shank: IWalkMass.ISegment;
  readonly foot: { readonly share: number; /** From the ankle. */ readonly centre: IAutoMovieVector3 };
}
export namespace IWalkMass {
  export interface ISegment {
    readonly share: number;
    /** Where the segment's centre lies on the way from its upper to its lower joint. */
    readonly along: number;
  }
}
