import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** Format the refused input, any feasible alternatives and the authoring fix. */
export function formatArchetypeRefusal(
  props: AutoMovieArchetypeRefusal.IProps,
  feasible: string | null,
): string {
  return `${props.archetype} ${props.axis}: ${props.reason}${
    feasible === null
      ? ""
      : `; feasible: ${feasible}`
  }; fix: ${props.fix}`;
}
