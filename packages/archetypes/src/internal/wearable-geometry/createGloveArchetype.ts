import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGlove } from "../../models/sport/equipment/AutoMovieArchetypeGlove";
import { GLOVE_BANDS } from "./GLOVE_BANDS";
import { GLOVE_UNITS } from "./GLOVE_UNITS";

/**
 * A fielder's glove or a catcher's mitt lying on its back, the pocket up and the
 * wrist opening toward `-Z`.
 */
export function createGloveArchetype(
  params: AutoMovieArchetypeGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGlove.Affordance,
  AutoMovieArchetypeGlove.Dimension
> {
  const width = { dimension: "width" } as const;
  const thickness = { dimension: "thickness" } as const;
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "glove",
    name: params.kind === "fielder" ? "fielder's glove" : "catcher's mitt",
    draw: {
      family: "glove",
      units: GLOVE_UNITS,
      seed,
      fixed: params,
      limits: {
        thickness: {
          minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
          source: "Measure the closed glove on its back.",
        },
        mass: {
          minimum: 0, maximum: null, open: "minimum", unit: "kg", required: true,
          source: "Weigh the finished item in kilograms.",
        },
      },
      choices: {
        kind: {
          value: params.kind,
          options: {
            fielder: { bands: GLOVE_BANDS.fielder },
            catcher: {
              bands: GLOVE_BANDS.catcher,
              limits: {
                width: {
                  minimum: 0, maximum: null, open: "minimum", unit: "m", required: true,
                  source: "Measure across the mitt. OBR 3.04 limits circumference, which does not determine width.",
                },
              },
            },
          },
        },
      },
    },
    parts: [
      {
        id: "glove",
        shape: {
          type: "box",
          width,
          height: thickness,
          depth: length,
        },
        color: "#8b4513",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "glove", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "hand",
        kind: "socket",
        at: {
          part: "glove",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "pocket",
        kind: "surface",
        direction: "normal",
        at: { part: "glove", align: { y: "max" } },
        width: { operator: "*", left: 1 / 2, right: width },
        depth: { operator: "*", left: 1 / 3, right: length },
      },
    ],
    physics: { mass, material: "leather" },
  };
}
