import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/** The refusal for the moment of a visual-only model. */
export function visualOnlyMassArchetype(archetype: string): AutoMovieArchetypeRefusal {
  return new AutoMovieArchetypeRefusal({
    archetype,
    kind: "parameter",
    axis: "body",
    value: null,
    reason: "a visual-only model has no moment of inertia",
    fix: "select a model with physical mass properties",
  });
}
