import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";
import { touching } from "../contact-surfaces/touching";
import { LONG_CANE_COLORS } from "./LONG_CANE_COLORS";
import { LONG_CANE_FOOT } from "./LONG_CANE_FOOT";
import { LONG_CANE_SPAN } from "./LONG_CANE_SPAN";
import { LONG_CANE_UNITS } from "./LONG_CANE_UNITS";

/**
 * A long white cane: a straight rigid shaft swept ahead of a blind traveller's
 * feet, held at its grip at the top and touching the floor at its tip.
 */
export function createLongCaneArchetype(
  params: AutoMovieArchetypeLongCane.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLongCane.Affordance,
  AutoMovieArchetypeLongCane.Dimension
> {
  const { id, location, colors: finish, foot: lower, ...sizes } = params;
  const colors = { ...LONG_CANE_COLORS, ...finish };
  const span = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured support component.",
  } as const;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const gripLength = { dimension: "gripLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const foot = { dimension: "foot" } as const;
  return {
    type: "model",
    id: id ?? "longCane",
    location,
    name: "long cane",
    draw: {
      family: "longCane",
      units: LONG_CANE_UNITS,
      seed,
      fixed: { ...sizes, foot: lower ?? LONG_CANE_FOOT },
      constraints: [LONG_CANE_SPAN],
      limits: {
        length: { ...span, source: "A cane has a length." },
        mass: { ...span, unit: "kg", source: "Weighed cane." },
        diameter: span,
        gripDiameter: { ...span, minimum: "diameter", open: undefined },
        gripLength: span,
        foot: span,
      },
    },
    relations: [{ type: "apart", things: ["handle"], from: ["shaft"] }],
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: foot } },
        },
        color: colors.foot,
      },
      {
        id: "white",
        shape: {
          type: "strut",
          radius,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: "handle", align: { y: "min" } },
        },
        color: colors.shaft,
      },
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          height: gripLength,
        },
        color: colors.handle,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "handle", align: { y: "max" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        radius,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
