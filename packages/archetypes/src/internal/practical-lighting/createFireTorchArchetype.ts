import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFireTorch } from "../../props/equipment/AutoMovieArchetypeFireTorch";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { drawLight } from "./drawLight";

/** A period torch standing upright, its wick head round the shaft's top. */
export function createFireTorchArchetype(
  params: AutoMovieArchetypeFireTorch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFireTorch.Affordance,
  AutoMovieArchetypeFireTorch.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawLight("fireTorch", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, diameter, headDiameter, mass } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeFireTorch.Dimension, number>>;
  // The wick head is as tall as it is wide.
  const held: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -1, powers: { headDiameter: 1 } },
      ],
    },
    { length, headDiameter },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "fire torch",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, diameter]),
          from: { part: null },
          to: { part: null, offset: { y: length } },
        },
        color: "#6b4a2b",
      },
      {
        id: "head",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, headDiameter]),
          from: { part: null, offset: { y: held } },
          to: { part: null, offset: { y: length } },
        },
        color: "#3a3330",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sumArchetypeTerms([0.5, length]) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: held,
      },
      {
        id: "light",
        kind: "socket",
        direction: "along",
        at: { part: null, offset: { y: length } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  });
}
