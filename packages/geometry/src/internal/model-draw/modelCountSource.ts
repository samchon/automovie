import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { modelBound } from "./modelBound";
import { selectModelClauses } from "./selectModelClauses";

type Draw = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelDraw>;
type Limit = IAutoMovieCompilerQueryContext.IData<IAutoMovieModelLimit>;

/** Identify the same whole-count rule on a selected draw and on a counted group. */
export function modelCountSource(
  draw: Draw,
  selected: Readonly<Record<string, string>>,
  name: string,
): { reason: string; minimum: number; maximum: number } | undefined {
  const limit = draw.limits?.[name] ??
    (draw.clauses?.length ? selectModelClauses(draw).draw.limits?.[name] : undefined) ??
    selectedLimit(draw.choices);
  if (!limit?.whole || limit.open || limit.unit !== "" || typeof limit.source !== "string" ||
      limit.minimum === null || typeof limit.minimum === "string" || typeof limit.maximum === "string") return undefined;
  try {
    const minimum: number = modelBound(limit.minimum, limit.unit).value;
    return { reason: limit.source, minimum, maximum: limit.maximum ?? 0xffff_ffff };
  } catch (error) {
    // The draw diagnoses an unreadable bound. It cannot establish a matching count rule.
    if (!(error instanceof RangeError)) throw error;
    return undefined;
  }

  function selectedLimit(choices: Draw["choices"]): Limit | undefined {
    for (const [axis, choice] of Object.entries(choices ?? {})) {
      const key = selected[axis];
      if (key === undefined) continue;
      const option = choice.options[key];
      if (!option) continue;
      const found = option.limits?.[name] ?? selectedLimit(option.choices);
      if (found) return found;
    }
    return undefined;
  }
}
