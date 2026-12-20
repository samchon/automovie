import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { LURE_UNITS } from "./LURE_UNITS";

/**
 * A small fishing lure along `+Z`, centred on the origin: a measured body, which the line ties to at its nose.
 */
export function createLureArchetype(
  params: AutoMovieArchetypeLure.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLure.Affordance,
  AutoMovieArchetypeLure.Dimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = { dimension: "thickness" } as const;
  const measure = {
    required: true, unit: "m", minimum: 0, maximum: null, open: "minimum",
    source: "Positive measured specimen dimension.",
  } as const;
  const weight = {
    ...measure, unit: "kg", source: "Weigh the complete specimen.",
  } as const;
  return {
    type: "model", id: params.id ?? "lure", location: params.location,
    name: "lure",
    draw: {
      family: "lure", units: LURE_UNITS, seed, fixed: params,
      limits: { length: measure, mass: weight, thickness: measure },
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: thickness,
          height: thickness,
          depth: length,
        },
        color: "#c0c4c8",
      },
    ],
    sites: [
      {
        id: "eye",
        kind: "socket",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
