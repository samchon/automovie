import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { AutoMovieArchetypeSpan } from "../../core/AutoMovieArchetypeSpan";

/** The point an end is at, in a pose. */
export function locateSpanArchetype(
  archetype: string,
  end: AutoMovieArchetypeSpan.IEnd,
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
): IAutoMovieVector3 {
  if (end.affordance !== undefined) {
    const found: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === end.affordance,
    );
    if (found === undefined)
      throw new AutoMovieArchetypeRefusal({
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
    return { ...found.frame.translation };
  }
  const part: IAutoMovieModelPart | undefined = parts.find(
    (p: IAutoMovieModelPart): boolean => p.id === end.part,
  );
  if (part === undefined)
    throw new AutoMovieArchetypeRefusal({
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
  return AutoMovieArchetypeFrame.point(
    part.transform ?? AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 }),
    end.at,
  );
}
