import type { IAutoMoviePlanarRegion } from "../geometry/primitive/IAutoMoviePlanarRegion";
import type { IAutoMovieQuaternion } from "../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * The wall of one boundary face and the openings cut through it, each of any
 * outline.
 *
 * The outlines are in the face's own XY, in metres. The standing wall is what is
 * left when the openings are subtracted from the wall, extruded by its depth.
 */
export interface IAutoMovieBoundaryWallCut {
  /** Outline of the wall with any holes it has by itself. */
  wall: IAutoMoviePlanarRegion;

  /** Thickness of the wall along the face's local Z, in metres. */
  depth: number;

  /** World position of the outlines' origin, on the face plane. */
  origin: IAutoMovieVector3;

  /** World rotation of the face. */
  rotation: IAutoMovieQuaternion;

  /** The openings, which may touch, overlap or cross the edge of the wall. */
  openings: IAutoMovieBoundaryWallCut.IOpening[];
}

/** Members of the cut wall. */
export namespace IAutoMovieBoundaryWallCut {
  /** One opening through the whole wall. */
  export interface IOpening {
    /** The architectural opening that declared it. */
    id: string;

    /** Outline of the void in the wall's XY. */
    outline: IAutoMoviePlanarRegion;
  }
}
