import type {
  IAutoMovieBoundaryFace,
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltBoundaryIndex,
  IAutoMovieBuiltEnvironment,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { appendRegionDefects } from "../built-outline/appendRegionDefects";
import { outlineIsClosed } from "../built-outline/outlineIsClosed";
import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";

export function validateBuiltBoundaries(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  spaceIds: ReadonlySet<string>,
  elementIds: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendSink.IPlacementTextItems,
): IAutoMovieBuiltBoundaryIndex.IMutable {
  const ids: Set<string> = collectDeclaredIds(
    environment.boundaries,
    `${root}.boundaries`,
    "boundary",
    collector,
  );
  const faces: Map<string, IAutoMovieBoundaryFace> = new Map();
  environment.boundaries.forEach(
    (boundary: IAutoMovieBuiltBoundary, index: number): void => {
      const path: string = `${root}.boundaries[${index}]`;
      collector.nonEmpty(`${path}.kind`, boundary.kind, "boundary kind");
      if (boundary.spaces.length < 1 || boundary.spaces.length > 2)
        collector.push(
          "range",
          `${path}.spaces`,
          `a boundary must enclose one space or separate two, but cited ${boundary.spaces.length}`,
          boundary.spaces,
        );
      AutoMovieEngineValidation.validateDeclaredReferences(
        boundary.spaces,
        spaceIds,
        `${path}.spaces`,
        "logical space",
        collector,
      );
      AutoMovieEngineValidation.validateDeclaredReferences(
        boundary.elements,
        elementIds,
        `${path}.elements`,
        "building element",
        collector,
      );
      if (boundary.face === undefined) return;
      const face: IAutoMovieBoundaryFace = boundary.face;
      const before: number = collector.items.length;
      collector.unitQuaternion(
        `${path}.face.rotation`,
        face.rotation,
        "boundary face rotation",
      );
      collector.positive(
        `${path}.face.thickness`,
        face.thickness,
        "boundary thickness",
      );
      if (
        outlineIsClosed(
          face.outline,
          3,
          `${path}.face.outline`,
          "boundary face outline",
          collector,
        )
      )
        appendRegionDefects(
          face.outline,
          `${path}.face.outline`,
          "boundary face outline",
          collector,
        );
      if (collector.items.length === before) faces.set(boundary.id, face);
    },
  );
  return { ids, faces };
}
