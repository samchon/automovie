import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import type { IEnvironmentInput } from "./IEnvironmentInput";

/**
 * Strip ONLY visual-only finish fields (`color`, `metallic`, `roughness`) on
 * built-in kinds whose `finish` carries no unrecognized extension keys, while
 * keeping physical `finish.material` and every extension/unrecognized field
 * inside the structural key (#8827).
 */
export function stripVisualFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
): unknown {
  if (finish !== null) {
    const { finish: _ignored, ...rest } = content as { readonly finish?: unknown; readonly [key: string]: unknown };
    const { color: _color, metallic: _metallic, roughness: _roughness, ...finishStructural } = finish;
    return { content: rest, finishStructural };
  }
  return content;
}
