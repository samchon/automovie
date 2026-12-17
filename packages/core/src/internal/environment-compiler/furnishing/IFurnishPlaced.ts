import type {
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import type { IFurnishPiece } from "./IFurnishPiece";
import type { IFurnishWall } from "./IFurnishWall";

/** A piece in its place. */
export interface IFurnishPlaced {
  /** Its name in the furnishing, such as `sofa` or `desk-2/chair`. */
  readonly name: string;

  /** The piece. */
  readonly piece: IFurnishPiece;

  /** Its frame in the room. */
  readonly frame: IAutoMovieTransform;

  /** Corners of its box on the floor plan, in order; `y` is the room's `Z`. */
  readonly area: readonly IAutoMoviePlanarPoint[];

  /** Height of its box's underside above the floor, metres. */
  readonly low: number;

  /** Height of its box's top. */
  readonly high: number;

  /** The floor that it keeps free. */
  readonly free: readonly IEnvironmentTaken[];

  /** Names of the pieces beneath it, when it lies on one. */
  readonly rests: readonly string[];

  /** Name of the piece that it is stated to reach under. */
  readonly under: string | null;

  /** The wall it stands against. */
  readonly mount: IFurnishPlaced.IMount | null;
}
export namespace IFurnishPlaced {
  /** A place against a wall. */
  export interface IMount {
    /** The wall. */
    readonly wall: IFurnishWall;

    /** Where the piece's box ends along the wall, metres. */
    readonly end: number;

    /** Where the middle of its box meets the wall's face, in the room. */
    readonly point: IAutoMoviePlanarPoint;
  }
}
