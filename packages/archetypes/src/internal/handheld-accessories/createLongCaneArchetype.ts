import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeLongCane } from "../../models/props/equipment/AutoMovieArchetypeLongCane";
import { LONG_CANE_BANDS } from "./LONG_CANE_BANDS";
import { LONG_CANE_UNITS } from "./LONG_CANE_UNITS";

/** An authored length of the red foot, metres. */
const FOOT: number = 0.25;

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
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured support component.",
  } as const;
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const gripLength = { dimension: "gripLength" } as const;
  const gripDiameter = { dimension: "gripDiameter" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const foot = { dimension: "foot" } as const;
  return {
    type: "model", id: params.id ?? "longCane", location: params.location,
    name: "long cane",
    draw: {
      family: "longCane", units: LONG_CANE_UNITS, seed, fixed: { foot: FOOT, ...params },
      limits: {
        length: { required: true, unit: "m", minimum: LONG_CANE_BANDS.length.minimum,
          maximum: LONG_CANE_BANDS.length.maximum, source: LONG_CANE_BANDS.length.source },
        mass: { ...span, unit: "kg", source: "Weighed cane." },
        diameter: span,
        gripDiameter: { ...span, minimum: "diameter", open: undefined },
        gripLength: span, foot: span,
      },
      // @todo Waits for geometry's relation between named parts and sites of a
      //   model: keep apart, lie inside, rest on. Then that relation replaces
      //   this row.
      constraints: [
        { terms: { length: 1, gripLength: -1, foot: -1 }, minimum: 0, reason: "The grip clears the red foot." },
      ],
    },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: foot } },
        },
        color: "#c0262d",
      },
      {
        id: "white",
        shape: {
          type: "strut",
          radius,
          from: { part: "shaft", align: { y: "max" } },
          to: { part: "handle", align: { y: "min" } },
        },
        color: "#f2f2f2",
      },
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          height: gripLength,
        },
        color: "#202020",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: length } },
        child: { part: "handle", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        grip: "power",
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
