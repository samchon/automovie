import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { modelSurface } from "../model-runtime/modelSurface";

/** Draw a bound form that reads no part under it, in its own frame. */
export function drawPartForm(
  form: Exclude<IAutoMovieModelDrawing["form"], { readonly type: "finish" | "truncate" }>,
): IAutoMovieResult<
  IAutoMovieMesh,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  null
> {
  return modelSurface({ form });
}
