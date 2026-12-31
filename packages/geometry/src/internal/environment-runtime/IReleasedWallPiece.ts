import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/** One releasable solid piece carved from a wall, floor, or roof face as an independent rest placement (#8818). */
export interface IReleasedWallPiece {
  /** Qualified placement id of the released piece at rest. */
  readonly id: string;
  /** Qualified id of the host wall/floor/roof element. */
  readonly wallId: string;
  /** Literal release piece id declared on the wall. */
  readonly releaseId: string;
  /** World-space rest frame of the released piece. */
  readonly frame: IAutoMovieRigidTransform;
  /** World-space bounding box of the released piece at rest. */
  readonly bounds: IAutoMovieWorldBounds;
  /** Closed 2D polygon outline in the host wall's local face coordinates, metres. */
  readonly outline: readonly IAutoMovieVector2[];
  /** Face area of the released piece in square metres. */
  readonly areaSquareMeters: number;
  /** Uncut face area of the host wall before release in square metres (drawn with no inner seam before release). */
  readonly uncutWallFaceAreaSquareMeters: number;
  /** Remaining volume of the host wall after cutting every valid release through its thickness, cubic metres. */
  readonly remainingWallVolumeCubicMeters: number;
  /** Thickness of the released piece in metres. */
  readonly thicknessMeters: number;
  /** Volume of the released piece in cubic metres (`areaSquareMeters * thicknessMeters`). */
  readonly volumeCubicMeters: number;
  /** Mass of the released piece in kilograms (`volumeCubicMeters * densityKgPerM3`), or `null` when density omitted. */
  readonly massKg: number | null;
  /** Route/sight opening portal activated from the release instant onward. */
  readonly portal: IAutoMovieEnvironmentRouteGraph.IPortal;
}
