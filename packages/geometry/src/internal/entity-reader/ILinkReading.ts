import type { AutoMovieGeometryPhysicalShapeRay } from "../../physics/collision/AutoMovieGeometryPhysicalShapeRay";

/* A link with what its plan's reader reads of it. */
export interface ILinkReading {
  /* Its children's places. */
  children: readonly number[];

  /* The surface of its own body in link coordinates, prepared at the first use. */
  surface: () => AutoMovieGeometryPhysicalShapeRay.ISurface;
}
