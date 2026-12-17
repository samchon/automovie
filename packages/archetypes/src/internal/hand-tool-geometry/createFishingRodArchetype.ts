import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFishingRod } from "../../props/tool/AutoMovieArchetypeFishingRod";
import { LONG_IMPLEMENT_DRAW_ROD_GRIP } from "./LONG_IMPLEMENT_DRAW_ROD_GRIP";
import { drawLongImplement } from "./drawLongImplement";

/** A fishing rod standing on its butt, gripped there and casting from its tip. */
export function createFishingRodArchetype(
  params: AutoMovieArchetypeFishingRod.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFishingRod.Affordance,
  AutoMovieArchetypeFishingRod.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLongImplement("fishingRod", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, shaftDiameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeFishingRod.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "fishingRod",
    dimensions: dimensions.value,
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius: shaftDiameter / 2,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
        color: "#2c2f33",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "rod",
          align: { y: "min" },
          offset: { y: LONG_IMPLEMENT_DRAW_ROD_GRIP / 2 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: shaftDiameter,
        length: LONG_IMPLEMENT_DRAW_ROD_GRIP,
      },
      {
        id: "tip",
        kind: "surface",
        direction: "along",
        at: { part: "rod", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
