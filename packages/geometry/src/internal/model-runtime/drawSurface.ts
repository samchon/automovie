import type { IAutoMovieGeometryError, IAutoMovieMesh } from "@automovie/interface";

import { finishMesh } from "../drawing-finish/finishMesh";
import { findingSegments } from "../family/findingSegments";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { ModelIssues } from "./ModelIssues";
import type { modelSurface } from "./modelSurface";

/** Let the caller that owns a local drawing place failures at its declaration. */
export function drawSurface(
  input: Parameters<typeof modelSurface>[0],
  issues: ModelIssues,
): IAutoMovieMesh {
  if ("cell" in input) {
    const mesh: IAutoMovieMesh = finishMesh(input.form, input.cell);
    const { middle } = input.cell;
    return middle.x || middle.y || middle.z
      ? transformMesh(mesh, { translation: middle })
      : mesh;
  }
  const warnings: IAutoMovieGeometryError[] = [];
  try {
    return modelDrawingMesh(input.form, undefined, warnings);
  } finally {
    for (const warning of warnings)
      issues.warn("model.drawing", "range", findingSegments(warning.path), warning.reason,
        typeof warning.value === "number" ? warning.value : null, warning.fix);
  }
}
