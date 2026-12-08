import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Format the refused input, any feasible alternatives and the authoring fix. */
export function formatArchetypeRefusal(
  props: AutoMovieArchetypeRefusal.IProps,
  feasible: AutoMovieArchetypeRefusal.Feasible | null,
): string {
  return `${props.archetype} ${props.axis}: ${props.reason}${
    feasible === null
      ? ""
      : `; feasible: ${AutoMovieArchetypeRefusal.describe(feasible)}`
  }; fix: ${props.fix}`;
}
