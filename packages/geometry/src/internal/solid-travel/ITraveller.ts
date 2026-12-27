import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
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
  /** How it moves from a second on. */
  pace(time: number): ITraveller.IPace;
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
    /** Half widths about the link origin, including the surface error. */
    readonly widths: readonly number[];
    /** Metres from the origin of the traveller within which the solid lies. */
    readonly reach: number;
  }

  export interface IPace {
    /** Second up to which it goes on so, `Infinity` after the last stop. */
    readonly until: number;
    /** Metres per second of its origin. */
    readonly velocity: IAutoMovieVector3;
    /** Radians per second about its origin. */
    readonly turn: number;
  }
}
