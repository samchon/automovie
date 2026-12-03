import type { IAutoMovieSampleProceduralSurface } from "./IAutoMovieSampleProceduralSurface";

/** A sample of one pattern piece's surface. */
export interface IAutoMovieSampleProceduralSurfacePiece {
  /** Discriminant of the pattern-piece sample. */
  type: "piece";

  /** The admitted surface, which carries `piece`. */
  surface: IAutoMovieSampleProceduralSurface.IPieceSurface;

  /** The piece mesh's UV0 at the point, finite. */
  uv: IAutoMovieSampleProceduralSurface.IPieceUv;

  /**
   * The point's offset along its surface normal in metres, `dot(position,
   * normal)` in object space at bind pose, finite.
   */
  offset: number;
}
