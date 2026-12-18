import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * One edge of a room. A wall of two thicknesses shows more than one face along
 * it.
 */
export interface IFurnishWall {
  /** The edge's name. */
  readonly edge: string;

  /**
   * Its frame on the floor: `+X` runs from its start to its end, left to right for
   * a person who faces it, and `+Z` leaves it into the room.
   */
  readonly frame: IAutoMovieTransform;

  /** Distance from its start to its end, metres. */
  readonly length: number;

  /** Its faces, each parallel to `+X`. */
  readonly faces: readonly IFurnishWall.IFace[];
}
export namespace IFurnishWall {
  /** A straight face of the wall. */
  export interface IFace {
    /** Where it starts along the edge, metres. */
    readonly from: number;

    /** Where it ends. */
    readonly to: number;

    /** How far it lies into the room, metres. */
    readonly depth: number;
  }
}
