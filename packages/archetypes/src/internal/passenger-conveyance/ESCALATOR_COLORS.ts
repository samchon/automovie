import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/** The authored colours of an escalator; none was measured. */
export const ESCALATOR_COLORS: Readonly<
  Record<AutoMovieArchetypeEscalator.Colored, string>
> = {
  landings: "#8a8f96",
  steps: "#3a3f46",
  skirts: "#a7abb0",
  panels: "#b9cbd2",
  rails: "#111111",
};
