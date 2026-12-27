import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChoppingBlock } from "../../models/props/equipment/AutoMovieArchetypeChoppingBlock";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
import { CHOPPING_BLOCK_COLORS } from "./CHOPPING_BLOCK_COLORS";
import { CHOPPING_BLOCK_UNITS } from "./CHOPPING_BLOCK_UNITS";

/** A chopping block: a sawn round standing on its end, on which logs are split. */
export function createChoppingBlockArchetype(
  params: AutoMovieArchetypeChoppingBlock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChoppingBlock.Affordance,
  AutoMovieArchetypeChoppingBlock.Dimension
> {
  const colors = { ...CHOPPING_BLOCK_COLORS, ...params.colors };
  const across = {
    operator: "*",
    left: 2,
    right: { dimension: "radius" },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "choppingBlock",
    name: "a chopping block",
    draw: {
      family: "choppingBlock",
      units: CHOPPING_BLOCK_UNITS,
      seed,
      fixed: params,
      limits: {
        radius: authoredLimit("m", "Measured chopping block radius"),
        height: authoredLimit("m", "Measured chopping block height"),
        mass: authoredLimit("kg", "Measured chopping block mass"),
      },
    },
    parts: [
      {
        id: "round",
        shape: {
          type: "cylinder",
          radius: { dimension: "radius" },
          height: { dimension: "height" },
        },
        color: colors.wood,
        roughness: SURFACE_ROUGHNESS.sawnWood,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "round", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "top",
        at: { part: "round", align: { y: "max" } },
        width: across,
        depth: across,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
