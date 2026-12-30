import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { touching } from "../contact-surfaces/touching";
import { AXILLARY_CRUTCH_BANDS } from "./AXILLARY_CRUTCH_BANDS";
import { AXILLARY_CRUTCH_COLORS } from "./AXILLARY_CRUTCH_COLORS";
import { AXILLARY_CRUTCH_FITS } from "./AXILLARY_CRUTCH_FITS";
import { AXILLARY_CRUTCH_UNITS } from "./AXILLARY_CRUTCH_UNITS";

/**
 * An axillary (underarm) crutch: a shaft from its rubber tip to its underarm
 * pad, with a handgrip across it where the hand bears the body's weight.
 */
export function createAxillaryCrutchArchetype(
  params: AutoMovieArchetypeAxillaryCrutch.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAxillaryCrutch.Affordance,
  AutoMovieArchetypeAxillaryCrutch.Dimension
> {
  const { id, location, colors: finish, ...fixed } = params;
  const colors = { ...AXILLARY_CRUTCH_COLORS, ...finish };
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
  const gripHeight = { dimension: "gripHeight" } as const;
  const splitHeight = { dimension: "splitHeight" } as const;
  const railHeight = { dimension: "railHeight" } as const;
  const padWidth = { dimension: "padWidth" } as const;
  const padHeight = { dimension: "padHeight" } as const;
  const padDepth = { dimension: "padDepth" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  const shaft = { operator: "-", left: length, right: padHeight } as const;
  const centre = { operator: "+", left: gripLength, right: diameter } as const;
  const rails = [
    { side: "front", z: { operator: "*", left: 0.5, right: centre } },
    { side: "back", z: { operator: "*", left: -0.5, right: centre } },
  ] as const;
  return {
    type: "model", id: id ?? "axillaryCrutch", location,
    name: "axillary crutch",
    draw: {
      family: "axillaryCrutch", units: AXILLARY_CRUTCH_UNITS, seed, fixed,
      bands: AXILLARY_CRUTCH_BANDS,
      constraints: AXILLARY_CRUTCH_FITS,
      laws: { gripDiameter: { operator: "*", left: 1, right: diameter } },
      limits: {
        mass: { ...span, unit: "kg", source: "Weighed crutch." },
        diameter: span, gripLength: span, gripDiameter: span, gripHeight: span, padHeight: span, padWidth: span,
        padDepth: { ...span, minimum: "diameter", open: undefined },
        splitHeight: span, railHeight: { ...span, minimum: "splitHeight" },
      },
    },
    relations: [
      { type: "on", things: ["frontRail", "backRail"], of: "pad" },
      { type: "apart", things: ["handgrip"], from: ["shaft", "frontFork", "backFork", "pad"] },
    ],
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: splitHeight } },
        },
        color: colors.frame,
      },
      ...rails.flatMap(({ side, z }) => [
        {
          id: side + "Fork",
          shape: {
            type: "strut", radius,
            from: { part: "shaft", align: { y: "max" } },
            to: { part: null, offset: { y: railHeight, z } },
          },
          color: colors.frame,
        },
        {
          id: side + "Rail",
          shape: {
            type: "strut", radius,
            from: { part: null, offset: { y: railHeight, z } },
            to: { part: null, offset: { y: shaft, z } },
          },
          color: colors.frame,
        },
      ] as const),
      {
        id: "handgrip",
        shape: {
          type: "strut",
          radius: { operator: "*", left: 0.5, right: gripDiameter },
          from: {
            part: null,
            offset: {
              y: gripHeight,
              z: { operator: "*", left: -0.5, right: gripLength },
            },
          },
          to: {
            part: null,
            offset: { y: gripHeight, z: { operator: "*", left: 0.5, right: gripLength } },
          },
        },
        color: colors.handgrip,
      },
      {
        id: "pad",
        shape: {
          type: "box",
          width: padDepth,
          height: padHeight,
          depth: padWidth,
        },
        color: colors.pad,
      },
    ],
    fits: [{ parts: ["shaft", "frontFork", "backFork", "frontRail", "backRail"], depth: radius }],
    connections: [
      {
        parent: { part: null, offset: { y: shaft } },
        child: { part: "pad", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handgrip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
        radius,
      },
      {
        id: "pad",
        at: { part: "pad", align: { y: "max" } },
        width: padDepth,
        depth: padWidth,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
