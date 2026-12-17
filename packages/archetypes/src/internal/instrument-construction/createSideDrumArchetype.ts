import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSideDrum } from "../../music/AutoMovieArchetypeSideDrum";
import { drawInstrument } from "./drawInstrument";

/**
 * A side drum standing on its bottom head: its shell, the batter head on top
 * and the sling's hook on the shell's side at its top edge.
 */
export function createSideDrumArchetype(
  params: AutoMovieArchetypeSideDrum.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSideDrum.Affordance,
  AutoMovieArchetypeSideDrum.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawInstrument("sideDrum", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { diameter, depth, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeSideDrum.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "side drum",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shell",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: depth } },
        },
        color: "#a3262d",
      },
    ],
    sites: [
      {
        id: "head",
        kind: "surface",
        at: { part: "shell", align: { y: "max" } },
        width: diameter,
        depth: diameter,
      },
      {
        id: "sling",
        kind: "hook",
        at: { part: "shell", align: { x: "max", y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
