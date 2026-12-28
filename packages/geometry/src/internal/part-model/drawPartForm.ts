import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { modelAttempt } from "../model-runtime/modelAttempt";

/** Draw a bound form that reads no part under it, in its own frame. */
export function drawPartForm(
  form: Exclude<IAutoMovieModelDrawing["form"], { readonly type: "finish" | "truncate" }>,
): IAutoMovieResult<
  IAutoMovieMesh,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  null
> {
  return modelAttempt("model.drawing", (): IAutoMovieMesh => modelDrawingMesh(form));
}
