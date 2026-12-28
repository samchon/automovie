import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";

/** A body with the places that it passes, prepared for gaps. */
export interface ITraveller {
  readonly id: string;
  readonly solids: readonly ITraveller.ISolid[];
  /** Seconds of its first and of its last stop. */
  readonly start: number;
  readonly end: number;
  /** Accepted stops in declaration order, before interpolation. */
  readonly stops: readonly ITraveller.IStop[];
  /** Index of the last accepted stop at or before a second, or -1. */
  passed(time: number): number;
  /** Where it is at a second. Before its first stop and after its last one it rests there. */
  place(time: number): IAutoMovieRigidTransform;
  /** The same place in binary64 alone, for a bound that allows for its error. */
  glance(time: number): IAutoMovieRigidTransform;
  /**
   * Write the rotation vector from one second to a later one of the same pace, in the common frame.
   * False where rounding could take the longer way round.
   */
  sweep(from: number, to: number, out: Float64Array): boolean;
  /** Upper bound on angular speed in radians per second. */
  angularSpeed(time: number): number;
}
export namespace ITraveller {
  export interface IStop extends IAutoMovieRigidTransform {
    readonly time: number;
  }

  export interface ISolid {
    readonly id: string;
    readonly source: IAutoMovieRigSolid;
    readonly path: readonly (string | number)[];
    /** Geometry in solid axes. Terrain is already in its link frame. */
    readonly body: ISurfaceGapBody;
    /** Place of the solid in its link, with a unit quaternion. */
    readonly frame: IAutoMovieRigidTransform;
    /** Half widths about the link origin, including the surface error. */
    readonly widths: readonly number[];
    /** Metres from the origin of the traveller within which the solid lies. */
    readonly reach: number;
  }
}
