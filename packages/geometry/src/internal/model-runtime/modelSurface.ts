import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { drawSurface } from "./drawSurface";
import { modelAttempt } from "./modelAttempt";

/** A rigid drawing in its own frame. Only a finish reads the size of its support. */
export function modelSurface(input:
  | { form: Exclude<IAutoMovieModelDrawing["form"], { type: "finish" | "truncate" }> }
  | { form: IAutoMovieModelDrawingFinish; cell: IFinishCell },
): ReturnType<typeof modelAttempt<IAutoMovieMesh>> {
  return modelAttempt("model.drawing", (issues) => drawSurface(input, issues));
}
