import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCrutch } from "../../models/props/equipment/AutoMovieArchetypeCrutch";
import { touching } from "../contact-surfaces/touching";
import { CRUTCH_BANDS } from "./CRUTCH_BANDS";
import { CRUTCH_COLORS } from "./CRUTCH_COLORS";
import { CRUTCH_PUBLISHED } from "./CRUTCH_PUBLISHED";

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
  const { id, location, colors: finish } = params;
  const colors = { ...CRUTCH_COLORS, ...finish };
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
    type: "model", id: id ?? "crutch", location,
    name: "forearm crutch",
    draw: {
      family: "crutch", seed, bands: CRUTCH_BANDS,
      fixed: {
        height: params.height,
        shaft: params.shaft,
        baseHeight: params.baseHeight,
        baseRadius: params.baseRadius,
        cuffSection: params.cuffSection,
        topSetback: params.topSetback,
        rise: params.rise ?? CRUTCH_PUBLISHED.rise,
        handleLength: params.handleLength ?? CRUTCH_PUBLISHED.handleLength,
        handleDiameter: params.handleDiameter ?? CRUTCH_PUBLISHED.handleDiameter,
        cuffDiameter: params.cuffDiameter ?? CRUTCH_PUBLISHED.cuffDiameter,
        mass: params.mass ?? CRUTCH_PUBLISHED.mass,
        endLean: -22.5,
      },
      laws: {
        endOffset: { type: "projection", length: "cuffSection", angle: "endLean", axis: "across" },
      },
      units: {
        height: "m", shaft: "m", baseHeight: "m", baseRadius: "m", cuffSection: "m", topSetback: "m",
        rise: "m", handleLength: "m", handleDiameter: "m", cuffDiameter: "m", mass: "kg",
        endLean: "degrees", endOffset: "m",
      },
      limits: {
        rise: span, handleLength: span, handleDiameter: span, cuffDiameter: span,
        mass: { ...span, unit: "kg", source: "Weighed crutch." },
        shaft: span, topSetback: span, cuffSection: span,
        baseHeight: { ...span, maximum: "height", open: "both" },
        baseRadius: { ...span, minimum: "shaft", open: undefined },
      },
    },
    parts: [
      {
        id: "tip",
        shape: {
          type: "strut",
          radius: baseRadius,
          from: { part: null },
          to: { part: null, offset: { y: baseHeight } },
        },
        color: colors.tip,
      },
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: "tip", align: { y: "max" } },
          to: junction,
        },
        color: colors.frame,
      },
      {
        id: "cuffPost",
        shape: {
          type: "strut",
          radius: shaft,
          from: junction,
          to: { part: null, offset: { y: top, z: { operator: "*", left: -1, right: topSetback } } },
        },
        color: colors.frame,
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: handleDiameter },
          from: junction,
          to: { part: null, offset: { y: height, z: handleLength } },
        },
        color: colors.handle,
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
        color: colors.cuff,
      },
    ],
    // The handle and the cuff's post start in the shaft's head.
    fits: [
      { parts: ["shaft", "cuffPost", "handle"], depth: shaft },
      { parts: ["cuffPost", "cuff"], depth: cuffSection },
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
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleDiameter,
        length: handleLength,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        radius: baseRadius,
      },
      {
        // Its radius is what the cuff and the leaning post leave clear.
        id: "cuff",
        passes: "circle",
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
