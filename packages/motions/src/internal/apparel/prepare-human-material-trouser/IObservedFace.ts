import type { IAutoMovieVector3, IAutoMovieRigidTransform, IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import type { ShapeContact } from "./ShapeContact";

export type IObservedFace = {
  geometry?: never;
  points: readonly IAutoMovieVector3[];
} | {
  geometry: ShapeContact;
  pose: IAutoMovieRigidTransform;
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
};
