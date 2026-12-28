import type { AutoMovieGeometryPhysics } from "@automovie/geometry";

/** A solid paired with its once-prepared bounds evaluator for reuse across openings. */
export interface IBoundedSolid<Solid> {
  readonly solid: Solid;
  readonly bounds: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds>;
}
