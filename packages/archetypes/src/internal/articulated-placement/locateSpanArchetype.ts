import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";

/** The point an end is at, in a pose. */
export function locateSpanArchetype(
  archetype: string,
  end: AutoMovieArchetypeSpan.IEnd,
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
  partIndices?: ReadonlyMap<string, number>,
  affordanceIndices?: ReadonlyMap<string, number>,
): AutoMovieArchetype.IAdmission<IAutoMovieVector3> {
  if (end.affordance !== undefined) {
    const hinted: number | undefined = affordanceIndices?.get(end.affordance);
    const candidate: IAutoMovieAffordance | undefined =
      hinted === undefined ? undefined : affordances[hinted];
    const found: IAutoMovieAffordance | undefined =
      candidate !== undefined && candidate.id === end.affordance
        ? candidate
        : affordances.find(
            (a: IAutoMovieAffordance): boolean => a.id === end.affordance,
          );
    if (found === undefined)
      return refuseArchetypeOperation({
        kind: "affordance",
        archetype,
        axis: "span",
        value: end.affordance,
        feasible: {
          kind: "alternatives",
          values: affordances.map((a: IAutoMovieAffordance): string => a.id),
        },
        reason: `a span ends at "${end.affordance}", which the model does not declare`,
        fix: "end the span at an affordance the model declares",
      });
    return { success: true, value: { ...found.frame.translation } };
  }
  if (end.part === null) return { success: true, value: { ...end.at } };
  const hintedPart: number | undefined = partIndices?.get(end.part);
  const candidatePart: IAutoMovieModelPart | undefined =
    hintedPart === undefined ? undefined : parts[hintedPart];
  const part: IAutoMovieModelPart | undefined =
    candidatePart !== undefined && candidatePart.id === end.part
      ? candidatePart
      : parts.find((p: IAutoMovieModelPart): boolean => p.id === end.part);
  if (part === undefined)
    return refuseArchetypeOperation({
      kind: "parameter",
      archetype,
      axis: "span",
      value: end.part,
      feasible: {
        kind: "alternatives",
        values: parts.map((p: IAutoMovieModelPart): string => p.id),
      },
      reason: `a span ends on the part "${end.part}", which the model does not have`,
      fix: "end the span on a part the model has",
    });
  const value: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
    part.transform ?? AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
    end.at,
  );
  return { success: true, value };
}
