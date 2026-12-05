import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { MATTRESS_SIZES } from "./MATTRESS_SIZES";
import { BedRecipe } from "./BedRecipe";

import type { IBedConstructionDrawn } from "./IBedConstructionDrawn";
import type { BedConstructionBuilder } from "./BedConstructionBuilder";

/**
 * Select the existing size, then draw the remaining dimensions in the saved
 * stream.
 */
export function drawBedConstruction<Id extends AutoMovieArchetypeBed.Affordance>(
  kind: AutoMovieArchetypeBed.Kind,
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): IBedConstructionDrawn<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBed.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBed.Dimension>(
      "bed",
      BedRecipe.UNITS,
      seed,
      params,
    );
  const size: Readonly<
    Partial<Record<AutoMovieArchetypeBed.Dimension, number>>
  > = session.model<AutoMovieArchetypeBed.Mattress>(
    "size",
    params.size,
    MATTRESS_SIZES[kind],
  ).figures;
  const d: Partial<Record<AutoMovieArchetypeBed.Dimension, number>> = {
    ...session.dimensions(BedRecipe.BANDS[kind], BedRecipe.BANDS),
    ...size,
  };
  const builder: BedConstructionBuilder<Id> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "soft",
    id: params.id,
    name:
      kind === "mattress"
        ? "mattress"
        : kind === "gurney"
          ? "stretcher"
          : `${kind} bed`,
    draw: session,
  });
  return { builder, d };
}
