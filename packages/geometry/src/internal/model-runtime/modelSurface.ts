import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { finishMesh } from "../drawing-finish/finishMesh";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";

/** A rigid drawing in its own frame. Only a finish reads the size of its support. */
export function modelSurface(input:
  | { form: Exclude<IAutoMovieModelDrawing["form"], { type: "finish" | "truncate" }> }
  | { form: IAutoMovieModelDrawingFinish; cell: IFinishCell },
): IAutoMovieMesh {
  if (!("cell" in input)) return modelDrawingMesh(input.form);
  const mesh: IAutoMovieMesh = finishMesh(input.form, input.cell);
  const { middle } = input.cell;
  return middle.x || middle.y || middle.z
    ? transformMesh(mesh, { translation: middle })
    : mesh;
}
