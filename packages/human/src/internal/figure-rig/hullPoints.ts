import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";

/** The corners of a part's hulls, in the frame of the part. */
export function hullPoints(
  { shapes }: IHumanFigure["solids"][number],
): readonly IAutoMovieVector3[] {
  return shapes.flatMap((shape): readonly IAutoMovieVector3[] =>
    shape.kind === "hull"
      ? shape.points.map(
          AutoMovieGeometryRigidTransform.preparePoint(shape.transform),
        )
      : [],
  );
}
