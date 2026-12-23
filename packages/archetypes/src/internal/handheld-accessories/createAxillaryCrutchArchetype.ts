import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { AXILLARY_CRUTCH_BANDS } from "./AXILLARY_CRUTCH_BANDS";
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
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured support component.",
  } as const;
  const published = statedOrPublished<AutoMovieArchetypeAxillaryCrutch.Dimension>(
    AXILLARY_CRUTCH_BANDS, AXILLARY_CRUTCH_UNITS, params,
  );
  const length = { dimension: "length" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const gripLength = { dimension: "gripLength" } as const;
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
    type: "model", id: params.id ?? "axillaryCrutch", location: params.location,
    name: "axillary crutch",
    draw: {
      family: "axillaryCrutch", units: AXILLARY_CRUTCH_UNITS, seed, fixed: params,
      bands: published.bands,
      limits: {
        ...published.limits,
        mass: { ...span, unit: "kg", source: "Weighed crutch." },
        diameter: span, gripLength: span, gripHeight: span, padHeight: span, padWidth: span,
        padDepth: { ...span, minimum: "diameter", open: undefined },
        splitHeight: span, railHeight: { ...span, minimum: "splitHeight" },
      },
      // @todo Waits for geometry's relation between named parts and sites of a
      //   model: keep apart, lie inside, rest on. Then that relation replaces
      //   these rows.
      constraints: [
        { terms: { padWidth: 1, gripLength: -1, diameter: -2 }, minimum: 0, reason: "Both rails land under the pad." },
        { terms: { gripHeight: 1, railHeight: -1, diameter: -0.5 }, minimum: 0, reason: "The handgrip clears the fork." },
        { terms: { length: 1, padHeight: -1, gripHeight: -1, diameter: -0.5 }, minimum: 0, reason: "The handgrip clears the pad." },
      ],
    },
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: splitHeight } },
        },
        color: "#b8bcc2",
      },
      ...rails.flatMap(({ side, z }) => [
        {
          id: side + "Fork",
          shape: {
            type: "strut", radius,
            from: { part: "shaft", align: { y: "max" } },
            to: { part: null, offset: { y: railHeight, z } },
          },
          color: "#b8bcc2",
        },
        {
          id: side + "Rail",
          shape: {
            type: "strut", radius,
            from: { part: null, offset: { y: railHeight, z } },
            to: { part: null, offset: { y: shaft, z } },
          },
          color: "#b8bcc2",
        },
      ] as const),
      {
        id: "handgrip",
        shape: {
          type: "strut",
          radius,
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
        color: "#2c2f33",
      },
      {
        id: "pad",
        shape: {
          type: "box",
          width: padDepth,
          height: padHeight,
          depth: padWidth,
        },
        color: "#3a3d42",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: shaft } },
        child: { part: "pad", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handgrip",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: diameter,
        length: gripLength,
      },
      {
        id: "tip",
        kind: "surface",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
      {
        id: "pad",
        kind: "surface",
        at: { part: "pad", align: { y: "max" } },
        width: padDepth,
        depth: padWidth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
