import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Report a dog dimension outside the open lower or optional upper bound. */
export function positiveDogRecipe(
  axis: string,
  value: number,
  unit: string,
  maximum?: number,
): AutoMovieArchetypeRefusal | undefined {
  if (value <= 0 || (maximum !== undefined && value > maximum))
    return new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype: "dog",
      axis,
      value,
      feasible: { kind: "range", minimum: 0, maximum: maximum ?? null, unit, open: "minimum" },
      reason: `${axis} must be positive${maximum === undefined ? "" : ` and fit within ${maximum} ${unit}`}`,
      fix: `supply a ${axis} in the stated range${axis === "collar.width" ? ", or name a cohort with a longer neck" : ""}`,
    });
}
