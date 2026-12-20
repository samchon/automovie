import type {
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysics } from "../../../physics/dynamics/AutoMovieGeometryPhysics";
import type { PhysicalShapeQueryWidening } from "./PhysicalShapeQueryWidening";

/** The proximity readings of one placed shape. */
export interface IPhysicalShapeQuery {
  /** World axis ends of a sphere or capsule; undefined for other shapes. */
  readonly roundEnds:
    | readonly [IAutoMovieVector3, IAutoMovieVector3]
    | undefined;
  /** Signed distance of a world segment, in metres. */
  distance: AutoMovieGeometryPhysics.SegmentDistance;
  /** Full contact reading of a world segment, optionally widened. */
  nearest(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    widening?: PhysicalShapeQueryWidening,
  ): IAutoMoviePhysicalShapeNearest.IResult;
}
