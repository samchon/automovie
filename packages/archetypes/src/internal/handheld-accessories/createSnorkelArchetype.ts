import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSnorkel } from "../../models/props/equipment/AutoMovieArchetypeSnorkel";
import { SNORKEL_UNITS } from "./SNORKEL_UNITS";

/** The tube's radius, metres. */
const RADIUS: number = 0.011;

/** The barrel's foot beside the head, seen from the mouth. */
const FOOT = { part: null, offset: { x: 0.04, z: -0.03 } } as const;

/** A snorkel with a mouthpiece and a vertical tube beside the head. */
export function createSnorkelArchetype(
  params: AutoMovieArchetypeSnorkel.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSnorkel.Affordance,
  AutoMovieArchetypeSnorkel.Dimension
> {
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "snorkel",
    name: "a snorkel",
    draw: {
      family: "snorkel",
      units: SNORKEL_UNITS,
      seed,
      fixed: params,
      limits: {
        length: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured snorkel barrel rise",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Measured snorkel mass",
        },
      },
    },
    parts: [
      {
        id: "barrel",
        shape: {
          type: "cylinder",
          radius: RADIUS,
          height: { dimension: "length" },
        },
        color: "#f2c230",
      },
      {
        id: "mouthpiece",
        shape: {
          type: "strut",
          radius: RADIUS,
          from: { part: null },
          to: FOOT,
        },
        color: "#1f2a36",
      },
    ],
    connections: [
      { parent: FOOT, child: { part: "barrel", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "top",
        kind: "socket",
        at: { part: "barrel", align: { y: "max" } },
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "rubber" },
  };
}
