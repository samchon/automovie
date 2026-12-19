import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFishingRod } from "../../models/props/tool/AutoMovieArchetypeFishingRod";
import { combine } from "../model-laws/combine";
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
  const values = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeFishingRod.Dimension, number>
  >;
  const { length, shaftDiameter, mass } = values;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { shaftDiameter: 1 } }] },
    values,
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "fishingRod",
    dimensions: dimensions.value,
    parts: [
      {
        id: "rod",
        shape: {
          type: "strut",
          radius,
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
          offset: { y: combine([0.5, LONG_IMPLEMENT_DRAW_ROD_GRIP]) },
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
