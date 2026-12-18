import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeChoppingBlock } from "../../props/equipment/AutoMovieArchetypeChoppingBlock";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { CHOPPING_BLOCK_BANDS } from "./CHOPPING_BLOCK_BANDS";
import { CHOPPING_BLOCK_UNITS } from "./CHOPPING_BLOCK_UNITS";

/** A chopping block: a sawn round standing on its end, on which logs are split. */
export function createChoppingBlockArchetype(
  params: AutoMovieArchetypeChoppingBlock.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeChoppingBlock.Affordance,
  AutoMovieArchetypeChoppingBlock.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeChoppingBlock.Dimension>({
      family: "choppingBlock",
      units: CHOPPING_BLOCK_UNITS,
      seed,
      fixed: params,
      bands: CHOPPING_BLOCK_BANDS,
    });
  if (!dimensions.success) return dimensions;
  const { radius, height, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeChoppingBlock.Dimension, number>
  >;
  const across: number = sumArchetypeTerms([2, radius]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "a chopping block",
    dimensions: dimensions.value,
    parts: [
      {
        id: "round",
        shape: { type: "cylinder", radius, height },
        color: "#8a6a45",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "round", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "round", align: { y: "max" } },
        width: across,
        depth: across,
      },
    ],
    physics: { mass, material: "wood" },
  });
}
