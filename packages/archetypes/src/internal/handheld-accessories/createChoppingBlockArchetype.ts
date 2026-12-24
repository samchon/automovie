import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChoppingBlock } from "../../models/props/equipment/AutoMovieArchetypeChoppingBlock";
import { touching } from "../contact-surfaces/touching";
import { CHOPPING_BLOCK_UNITS } from "./CHOPPING_BLOCK_UNITS";

/** A chopping block: a sawn round standing on its end, on which logs are split. */
export function createChoppingBlockArchetype(
  params: AutoMovieArchetypeChoppingBlock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeChoppingBlock.Affordance,
  AutoMovieArchetypeChoppingBlock.Dimension
> {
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
        radius: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured chopping block radius",
        },
        height: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured chopping block height",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Measured chopping block mass",
        },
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
        color: "#8a6a45",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "round", align: { y: "min" } } },
    ],
    sites: touching([
      {
        id: "top",
        kind: "surface",
        at: { part: "round", align: { y: "max" } },
        width: across,
        depth: across,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
}
