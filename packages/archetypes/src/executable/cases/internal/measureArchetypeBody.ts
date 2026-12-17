import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { readArchetypeMeasure } from "./readArchetypeMeasure";

/**
 * What a finished model shows about its body, as text two models share only
 * when they are the same: its extent along each axis, its mass, and every
 * joint and site as the compiled model publishes it.
 *
 * It is read from the compiled parts, masses and affordances, never from the
 * dimensions the model reports about itself.
 */
export function measureArchetypeBody(model: AutoMovieArchetype): string {
  return JSON.stringify([
    ...(["x", "y", "z"] as const).map(
      (along: "x" | "y" | "z"): number =>
        readArchetypeMeasure(model, { type: "extent", along }),
    ),
    model.properties?.mass ?? 0,
    model.affordances,
  ]);
}
