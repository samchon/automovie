import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { poseArchetypeSpanGrips } from "./poseArchetypeSpanGrips";
import { prepareResolveArchetypeSpanParts } from "./prepareResolveArchetypeSpanParts";
import { stateSpanArchetype } from "./stateSpanArchetype";

/** Prepare the fixed line attachment order for the same model's poses. */
export function preparePoseSpanArchetype(
  archetype: string,
  declarations: readonly AutoMovieArchetypeSpan.ISpan[],
  rest: readonly IAutoMovieModelPart[],
): AutoMovieArchetypeSpan.Pose {
  if (declarations.length === 0)
    return (
      parts: IAutoMovieModelPart[],
      affordances: IAutoMovieAffordance[],
    ): ReturnType<AutoMovieArchetypeSpan.Pose> =>
      ({ success: true, value: { parts, affordances } });
  // The order, local anchor and held-grip axis must use one declaration.
  const spans: AutoMovieArchetypeSpan.ISpan[] = declarations.map(
    (
      { id, from, to, radius, length }: AutoMovieArchetypeSpan.ISpan,
    ): AutoMovieArchetypeSpan.ISpan =>
      ({ id, from: copy(from), to: copy(to), radius, length }),
  );
  const plan: ReturnType<typeof prepareResolveArchetypeSpanParts> =
    prepareResolveArchetypeSpanParts(archetype, spans, rest);
  if (!plan.success) return (): ReturnType<AutoMovieArchetypeSpan.Pose> => ({
    ...plan,
    errors: plan.errors.map((
      error: IAutoMovieArchetypeError,
    ): IAutoMovieArchetypeError => ({
      ...error,
      feasible: error.feasible?.kind === "alternatives"
        ? { ...error.feasible, values: [...error.feasible.values] } : error.feasible,
    })),
  });
  const resolve: typeof plan.value = plan.value;
  return (
    parts: IAutoMovieModelPart[],
    affordances: IAutoMovieAffordance[],
  ): ReturnType<AutoMovieArchetypeSpan.Pose> => {
    const resolved: ReturnType<typeof resolve> = resolve(parts, (
      span: AutoMovieArchetypeSpan.ISpan,
      current: readonly IAutoMovieModelPart[],
      partIndices: ReadonlyMap<string, number>,
    ): ReturnType<typeof stateSpanArchetype> =>
      stateSpanArchetype(archetype, span, current, affordances, partIndices));
    if (!resolved.success) return resolved;
    const posed: ReturnType<typeof poseArchetypeSpanGrips> = poseArchetypeSpanGrips(
      archetype,
      spans,
      resolved.value.states,
      affordances,
    );
    if (!posed.success) return posed;
    return {
      success: true,
      value: { parts: resolved.value.parts, affordances: posed.value },
    };
  };

  function copy(end: AutoMovieArchetypeSpan.IEnd): AutoMovieArchetypeSpan.IEnd {
    const { type } = end;
    if (type === "part") {
      const { x, y, z } = end.at;
      return { type, part: end.part, at: { x, y, z }, overhang: end.overhang };
    }
    return { type, affordance: end.affordance, overhang: end.overhang };
  }
}
