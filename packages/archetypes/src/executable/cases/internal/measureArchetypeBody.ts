import type { AutoMovieArchetype } from "../../../models/core/AutoMovieArchetype";
import { readArchetypeMeasure } from "./readArchetypeMeasure";

/**
 * What a finished model shows about its body, as text two models share only
 * when they are the same: its extent along each axis, its mass, every joint
 * and site as the compiled model publishes it, every compiled part's geometry
 * and placement, and whatever the family's own consumer reads from it.
 *
 * It is read from the compiled model, never from the dimensions the model
 * reports about itself.
 *
 * @param consumers The family's consumer of the model, such as a swing's seat.
 */
export function measureArchetypeBody(
  model: AutoMovieArchetype,
  consumers?: (model: AutoMovieArchetype) => unknown,
): string {
  return JSON.stringify([
    ...(["x", "y", "z"] as const).map(
      (along: "x" | "y" | "z"): number =>
        readArchetypeMeasure(model, { type: "extent", along }),
    ),
    model.properties?.mass ?? 0,
    // The whole body, so a dimension that moves mass without changing its
    // total still shows in the centre of mass and inertia.
    model.body,
    model.properties?.inertia ?? null,
    model.affordances,
    model.parts,
    consumers?.(model) ?? null,
  ]);
}
