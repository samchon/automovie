import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCandle } from "../../props/household/AutoMovieArchetypeCandle";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { drawLight } from "./drawLight";

/** A taper candle standing on its base, its wick at the top. */
export function createCandleArchetype(
  params: AutoMovieArchetypeCandle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCandle.Affordance,
  AutoMovieArchetypeCandle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLight("candle", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCandle.Dimension, number>
  >;
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  const middle: number = sumArchetypeTerms([0.5, length]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "candle",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
        color: "#f4efe1",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: middle },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: null, offset: { y: length } },
      },
    ],
    physics: { mass, material: "wax", acoustic: "soft" },
  });
}
