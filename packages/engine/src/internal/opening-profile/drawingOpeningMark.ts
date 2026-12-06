import type { IAutoMovieBuiltBoundary, IAutoMovieBuiltOpening, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFrame, IAutoMovieDrawingOpeningMark, IAutoMovieDrawingPoint, IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IDrawingOpeningMarkExtent } from "./IDrawingOpeningMarkExtent";
import { boundaryFacePoint } from "../drawing-triangles/boundaryFacePoint";
import { boundaryOf } from "../drawing-design/boundaryOf";
import { openingNominalExtent } from "./openingNominalExtent";
import { openingOutlinePoints } from "./openingOutlinePoints";
import { projectDrawingPoint } from "../drawing-projection/projectDrawingPoint";
import { roundDrawingPoint } from "../drawing-rounding/roundDrawingPoint";

export function drawingOpeningMark(
  design: IAutoMovieDrawingDesignIndex,
  frame: IAutoMovieDrawingFrame,
  opening: IAutoMovieBuiltOpening,
): IAutoMovieDrawingOpeningMark {
  const identity: Pick<
    IAutoMovieDrawingOpeningMark,
    "opening" | "boundary" | "kind" | "fill"
  > = {
    opening: opening.id,
    boundary: opening.boundary,
    kind: opening.kind,
    fill: opening.fill,
  };
  const extent: IDrawingOpeningMarkExtent | null = openingNominalExtent(
    design,
    opening,
  );
  if (extent === null)
    return {
      ...identity,
      basis: "none",
      polygon: [],
      width: null,
      height: null,
    };
  if (extent.basis === "fill")
    return {
      ...identity,
      basis: "fill",
      polygon: [],
      width: extent.width,
      height: extent.height,
    };
  const boundary: IAutoMovieBuiltBoundary = boundaryOf(
    design,
    opening.boundary,
  )!;
  return {
    ...identity,
    basis: "profile",
    polygon: openingOutlinePoints(opening.profile!).map(
      (point: IAutoMoviePlanarPoint): IAutoMovieDrawingPoint =>
        roundDrawingPoint(
          projectDrawingPoint(
            frame,
            boundaryFacePoint(boundary.face!, point),
          ),
        ),
    ),
    width: extent.width,
    height: extent.height,
  };
}
