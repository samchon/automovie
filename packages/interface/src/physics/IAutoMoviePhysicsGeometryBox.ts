import type { IAutoMoviePhysicalShapeBox } from "./IAutoMoviePhysicalShapeBox";

/** An axis-aligned box in the shape frame with positive half-extents in metres. */
export interface IAutoMoviePhysicsGeometryBox
  extends Readonly<Pick<IAutoMoviePhysicalShapeBox, "kind" | "halfExtents">> {}
