import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeAxillaryCrutch } from "../../models/props/equipment/AutoMovieArchetypeAxillaryCrutch";
import { combine } from "../model-laws/combine";
import { AXILLARY_CRUTCH_BANDS } from "./AXILLARY_CRUTCH_BANDS";
import { AXILLARY_CRUTCH_GRIP } from "./AXILLARY_CRUTCH_GRIP";
import { AXILLARY_CRUTCH_GRIP_LENGTH } from "./AXILLARY_CRUTCH_GRIP_LENGTH";
import { AXILLARY_CRUTCH_PAD_DEPTH } from "./AXILLARY_CRUTCH_PAD_DEPTH";
import { AXILLARY_CRUTCH_PAD_HEIGHT } from "./AXILLARY_CRUTCH_PAD_HEIGHT";
import { AXILLARY_CRUTCH_PAD_WIDTH } from "./AXILLARY_CRUTCH_PAD_WIDTH";
import { AXILLARY_CRUTCH_UNITS } from "./AXILLARY_CRUTCH_UNITS";

/**
 * An axillary (underarm) crutch: a shaft from its rubber tip to its underarm
 * pad, with a handgrip across it where the hand bears the body's weight.
 */
export function createAxillaryCrutchArchetype(
  params: AutoMovieArchetypeAxillaryCrutch.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeAxillaryCrutch.Affordance,
  AutoMovieArchetypeAxillaryCrutch.Dimension
> {
  const dimensions =
    AutoMovieCoreModelCompiler.draw<AutoMovieArchetypeAxillaryCrutch.Dimension>(
      {
        family: "axillaryCrutch",
        units: AXILLARY_CRUTCH_UNITS,
        seed,
        fixed: params,
        bands: AXILLARY_CRUTCH_BANDS,
      },
    );
  if (!dimensions.success) return dimensions;
  const { length, diameter, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeAxillaryCrutch.Dimension, number>
  >;
  const grip: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: AXILLARY_CRUTCH_GRIP, powers: { length: 1 } }] },
    { length },
  );
  // The shaft ends where the pad, which tops the drawn length, begins.
  const shaft: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -AXILLARY_CRUTCH_PAD_HEIGHT },
      ],
    },
    { length },
  );
  const radius: number = combine([0.5, diameter]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "axillary crutch",
    dimensions: dimensions.value,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius,
          from: { part: null },
          to: { part: null, offset: { y: shaft } },
        },
        color: "#b8bcc2",
      },
      {
        id: "handgrip",
        shape: {
          type: "strut",
          radius,
          from: {
            part: null,
            offset: {
              y: grip,
              z: combine([-0.5, AXILLARY_CRUTCH_GRIP_LENGTH]),
            },
          },
          to: {
            part: null,
            offset: { y: grip, z: combine([0.5, AXILLARY_CRUTCH_GRIP_LENGTH]) },
          },
        },
        color: "#2c2f33",
      },
      {
        id: "pad",
        shape: {
          type: "box",
          width: AXILLARY_CRUTCH_PAD_DEPTH,
          height: AXILLARY_CRUTCH_PAD_HEIGHT,
          depth: AXILLARY_CRUTCH_PAD_WIDTH,
        },
        color: "#3a3d42",
      },
    ],
    connections: [
      {
        parent: { part: "shaft", align: { y: "max" } },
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
        length: AXILLARY_CRUTCH_GRIP_LENGTH,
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
        width: AXILLARY_CRUTCH_PAD_DEPTH,
        depth: AXILLARY_CRUTCH_PAD_WIDTH,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  });
}
