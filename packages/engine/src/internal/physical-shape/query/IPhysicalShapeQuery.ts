import type { IAutoMovieVector3, IAutoMoviePhysicalShapeNearest } from "@automovie/interface";

import type { AutoMovieEnginePhysics } from "../../../physics/AutoMovieEnginePhysics";
import type { PhysicalShapeQueryWidening } from "./PhysicalShapeQueryWidening";

/*
 * The readings of one placed shape.
 */
export interface IPhysicalShapeQuery {
  readonly roundEnds:
    | readonly [IAutoMovieVector3, IAutoMovieVector3]
    | undefined;
  distance: AutoMovieEnginePhysics.ISegmentDistance;
  nearest(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    widening?: PhysicalShapeQueryWidening,
  ): IAutoMoviePhysicalShapeNearest.IResult;
}
