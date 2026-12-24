import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { touching } from "../contact-surfaces/touching";
import { CRUTCH_BANDS } from "./CRUTCH_BANDS";

/**
 * The published sizes of `CRUTCH_SOURCE`, for an author who measured no other
 * crutch: the cuff's height above the handle, the handle, the cuff's inside
 * diameter and the whole mass, metres and kilograms.
 */
const PUBLISHED = {
  rise: 9 * AutoMovieArchetypeUnits.INCH,
  handleLength: 4.25 * AutoMovieArchetypeUnits.INCH,
  handleDiameter: 1.5 * AutoMovieArchetypeUnits.INCH,
  cuffDiameter: 3.5 * AutoMovieArchetypeUnits.INCH,
  mass: 0.5528,
} as const;

/**
 * A single digital forearm crutch with an open half cuff, a handle along `+Z`
 * and a base that stands at the origin. The post to the cuff leans back from
 * the handle and meets the middle of the cuff.
 */
export function createCrutchArchetype(
  params: AutoMovieArchetypeCrutch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCrutch.Affordance,
  AutoMovieArchetypeCrutch.Dimension
> {
  const span = {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit: "m",
    source: "Measured support component.",
  } as const;
  const height = { dimension: "height" } as const;
  const shaft = { dimension: "shaft" } as const;
  const baseHeight = { dimension: "baseHeight" } as const;
  const baseRadius = { dimension: "baseRadius" } as const;
  const cuffSection = { dimension: "cuffSection" } as const;
  const topSetback = { dimension: "topSetback" } as const;
  const junction = { part: null, offset: { y: height } } as const;
  const handleLength = { dimension: "handleLength" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const section = {
    operator: "+",
    left: { operator: "*", left: 0.5, right: { dimension: "cuffDiameter" } },
    right: cuffSection,
  } as const;
  const top = {
    operator: "+",
    left: height,
    right: { dimension: "rise" },
  } as const;
  return {
    type: "model", id: params.id ?? "crutch", location: params.location,
    name: "forearm crutch",
    draw: takeStatedSizes<AutoMovieArchetypeCrutch.Dimension>({
      family: "crutch", seed, fixed: { ...PUBLISHED, ...params }, bands: CRUTCH_BANDS,
      units: {
        height: "m", shaft: "m", baseHeight: "m", baseRadius: "m", cuffSection: "m", topSetback: "m",
        rise: "m", handleLength: "m", handleDiameter: "m", cuffDiameter: "m", mass: "kg",
      },
      limits: {
        rise: span, handleLength: span, handleDiameter: span, cuffDiameter: span,
        mass: { ...span, unit: "kg", source: "Weighed crutch." },
        shaft: span, topSetback: span, cuffSection: span,
        baseHeight: { ...span, maximum: "height", open: "both" },
        baseRadius: { ...span, minimum: "shaft", open: undefined },
      },
    }),
    parts: [
      {
        id: "tip",
        shape: {
          type: "strut",
          radius: baseRadius,
          from: { part: null },
          to: { part: null, offset: { y: baseHeight } },
        },
        color: "#33363a",
      },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "tip", align: { y: "max" } },
          to: junction,
        },
        color: "#a5b0b7",
      },
      {
        id: "cuffPost",
        shape: {
          type: "strut",
          radius: shaft,
          from: junction,
          to: { part: null, offset: { y: top, z: { operator: "*", left: -1, right: topSetback } } },
        },
        color: "#a5b0b7",
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: handleDiameter },
          from: junction,
          to: { part: null, offset: { y: height, z: handleLength } },
        },
        color: "#33363a",
      },
      {
        // The middles of the four edges carry the published inner diameter.
        id: "cuff",
        shape: {
          type: "path",
          radius: cuffSection,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: { x: section, y: section },
              from: 180,
              to: 360,
              segments: 4,
              touch: "face",
            },
          ],
        },
        color: "#33363a",
      },
    ],
    connections: [
      {
        parent: {
          part: "cuffPost",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        child: { part: "cuff", station: { arc: 0, angle: 270 } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        // Its radius is what the cuff and the leaning post leave clear.
        id: "cuff",
        kind: "circular-aperture",
        at: {
          part: "cuff",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "metal" },
  };
}
