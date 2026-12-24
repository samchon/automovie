import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRock } from "../../models/nature/AutoMovieArchetypeRock";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import { ROCK_BANDS } from "./ROCK_BANDS";
import { ROCK_COLOR } from "./ROCK_COLOR";
import { ROCK_UNITS } from "./ROCK_UNITS";

/** Declare a loose stone. */
export function createRockArchetype(
  params: AutoMovieArchetypeRock.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRock.Affordance,
  AutoMovieArchetypeRock.Dimension
> {
  const { kind, form } = params;
  const diameter = { dimension: "diameter" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const density = {
    operator: "*",
    left: 1000,
    right: { dimension: "gravity" },
  } as const;
  return {
    type: "model",
    id: params.id ?? "rock",
    name: kind,
    location: params.location,
    draw: {
      family: "rock",
      units: ROCK_UNITS,
      seed,
      fixed: { diameter: params.diameter, gravity: params.gravity },
      choices: {
        kind: {
          value: kind,
          options: {
            cobble: {
              choices: {
                source: specimenChoice(
                  params.source,
                  ROCK_BANDS.cobble,
                  ROCK_UNITS,
                ),
              },
            },
            boulder: {
              choices: {
                source: specimenChoice(
                  params.source,
                  ROCK_BANDS.boulder,
                  ROCK_UNITS,
                ),
              },
            },
          },
        },
        form: { value: form, options: { ball: {}, irregular: {} } },
      },
    },
    parts: [
      {
        id: "stone",
        color: params.color ?? ROCK_COLOR,
        surface: "stone",
        shape: params.form === "ball"
          ? { type: "sphere", radius }
          : {
              type: "stone",
              diameter,
              seed: params.outline,
              height: params.height,
              breadth: params.breadth,
              corners: params.corners,
            },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "stone", align: { y: "min" } } },
    ],
    sites: touching(
      kind === "cobble"
        ? [
            {
              id: "grip",
              kind: "handle",
              symmetry: "round",
              at: {
                part: "stone",
                align: { x: "centroid", y: "centroid", z: "centroid" },
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              grip: "power",
              aperture: params.form === "irregular"
                ? (params.breadth ?? diameter)
                : diameter,
            },
          ]
        : [
            {
              id: "top",
              kind: "surface",
              at: {
                part: "stone",
                farthest: { x: 0, y: 1, z: 0 },
              },
            },
            {
              id: "side",
              kind: "surface",
              at: {
                part: "stone",
                cast: {
                  from: { part: "stone", align: { y: "center" } },
                  toward: { x: 0, y: 0, z: 1 },
                  stop: "exit",
                },
                facing: { out: { x: 0, y: 0, z: 1 } },
              },
            },
          ],
    ),
    physics: {
      density,
      material: "stone",
      rests: "stone",
      ground: params.ground,
    },
  };
}
