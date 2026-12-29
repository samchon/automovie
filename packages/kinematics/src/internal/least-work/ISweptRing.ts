import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One initial derivative sweep of a rig loop's two exclusive paths and endpoint frames. */
export interface ISweptRing {
  readonly first: {
    readonly link: IAutoMovieVector3;
    readonly at: IAutoMovieRigidTransform;
  };
  readonly second: {
    readonly link: IAutoMovieVector3;
    readonly at: IAutoMovieRigidTransform;
  };
  /** Side 0 joints ordered from lowest common ancestor toward frame `a`. */
  readonly side0: readonly ISweptRing.IJoint[];
  /** Side 1 joints ordered from lowest common ancestor toward frame `b`. */
  readonly side1: readonly ISweptRing.IJoint[];
}
export namespace ISweptRing {
  /** World-space link twist induced by one coordinate at the swept pose. */
  export interface IJoint {
    readonly coordinate: number;
    /** Linear derivative of the endpoint's link origin per coordinate unit, metres. */
    readonly shift: IAutoMovieVector3;
    /** Angular derivative of the endpoint's link per coordinate unit, radians. */
    readonly turn: IAutoMovieVector3;
  }
}
