import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import type { IVisualFinish } from "./IVisualFinish";

/** Reuse the previous private key only for an exact match, including signed zero. */
export function visualFinishKey(
  finish: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null,
  previous: IVisualFinish | null | undefined,
): IVisualFinish | null {
  if (finish === null) return null;
  const metallic = finish.metallic ?? null;
  const roughness = finish.roughness ?? null;
  if (previous && previous.color === finish.color &&
    Object.is(previous.metallic, metallic) && Object.is(previous.roughness, roughness)) return previous;
  return { color: finish.color, metallic, roughness };
}
