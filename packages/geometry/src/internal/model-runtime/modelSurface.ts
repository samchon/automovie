import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { finishMesh } from "../drawing-finish/finishMesh";
import { findingSegments } from "../family/findingSegments";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { ModelIssues } from "./ModelIssues";
import { modelAttempt } from "./modelAttempt";

/** A rigid drawing in its own frame. Only a finish reads the size of its support. */
export function modelSurface(input:
  | { form: Exclude<IAutoMovieModelDrawing["form"], { type: "finish" | "truncate" }> }
  | { form: IAutoMovieModelDrawingFinish; cell: IFinishCell },
): ReturnType<typeof modelAttempt<IAutoMovieMesh>> {
  return modelAttempt("model.drawing", (issues) => drawSurface(input, issues));
}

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
