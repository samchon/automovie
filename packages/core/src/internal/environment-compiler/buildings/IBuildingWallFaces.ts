import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * Where a wall's two faces start and end, joined to its neighbours.
 *
 * Together with the wall's two corners they bound its ground area, which meets
 * every neighbour's along the line from the corner to the face's end.
 */
export interface IBuildingWallFaces {
  /** The face on the left of the wall's direction. */
  readonly left: IBuildingWallFaces.IFace;

  /** The face on its right. */
  readonly right: IBuildingWallFaces.IFace;
}
export namespace IBuildingWallFaces {
  /** One face, along the wall's direction. */
  export interface IFace {
    /** Its end at the wall's first corner. */
    readonly from: IAutoMoviePlanarPoint;

    /** Its end at the wall's second corner. */
    readonly to: IAutoMoviePlanarPoint;
  }
}
