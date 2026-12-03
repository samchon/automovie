import { AutoMovieArchetypeRefusal } from "../AutoMovieArchetypeRefusal";

/*
 * Narrows a family-wide saved value to the alternatives one variant makes;
 * every seeded draw goes through an `AutoMovieArchetypeDrawSession`.
 */
export namespace ArchetypeDraw {
  /*
   * A saved value narrowed to the alternatives one variant makes.
   *
   * A saved record spans every variant of a producer family, so a value such as
   * a model is typed by the union of every variant's. The variant that is
   * selected declares its own alternatives; this returns the alternative the
   * value names, typed by them.
   * Parameter archetype: The producer's name.
   * Parameter axis: The parameter's name.
   * Parameter value: The saved value, or undefined when none was given.
   * Parameter alternatives: The variant's own alternatives; none for a variant that
   * has none.
   * Returns: The matching alternative, or undefined when no value was given.
   * When a value is given that is not one of
   * the alternatives.
   */
  export function admit<Value extends string, Narrow extends Value>(
    archetype: string,
    axis: string,
    value: Value | undefined,
    alternatives: readonly Narrow[],
  ): Narrow | undefined {
    if (value === undefined) return undefined;
    const found: Narrow | undefined = alternatives.find(
      (alternative: Narrow): boolean => alternative === value,
    );
    if (found !== undefined) return found;
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis,
      value,
      feasible: { kind: "alternatives", values: alternatives },
      reason: `${axis} "${value}" is not one this variant makes`,
      fix: `set ${axis} to one of the listed values`,
    });
  }
}
