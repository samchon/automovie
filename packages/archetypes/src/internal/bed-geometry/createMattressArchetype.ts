import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeMattress } from "../../models/furniture/AutoMovieArchetypeMattress";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/** A mattress resting directly on the floor. */
export function createMattressArchetype(
  params: AutoMovieArchetypeMattress.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMattress.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed("mattress", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, length, thickness, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeBed.Dimension, number>>;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "mattress",
    dimensions: dimensions.value,
    parts: [
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "mattress", align: { y: "min" } },
      },
    ],
    sites: declareBedSites("mattress", width, length),
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
