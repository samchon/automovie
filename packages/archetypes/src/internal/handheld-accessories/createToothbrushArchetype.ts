import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeToothbrush } from "../../props/equipment/AutoMovieArchetypeToothbrush";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { drawCareItem } from "./drawCareItem";

/** The bristle head's length, metres. */
const HEAD: number = 0.028;

/**
 * A toothbrush lying along `+Z`: a round handle from its butt and, as wide as
 * the handle, the bristle head that ends it.
 */
export function createToothbrushArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeToothbrush.Affordance,
  AutoMovieArchetypeToothbrush.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("toothbrush", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeToothbrush.Dimension, number>
  >;
  // Where the handle ends and the bristle head begins, and how tall the head
  // stands, follow from the drawn length and width.
  const neck: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [{ factor: 1, powers: { length: 1 } }, { factor: -HEAD }],
    },
    { length },
  );
  const bristle: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 1.6, powers: { width: 1 } }] },
    { width },
  );
  const radius: number = sumArchetypeTerms([0.5, width]);
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.toothbrush,
    dimensions: dimensions.value,
    parts: [
      {
        id: "handle",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: radius } },
          to: { part: null, offset: { y: radius, z: neck } },
        },
        color: "#3f8fc4",
      },
      {
        id: "head",
        shape: { type: "box", width, height: bristle, depth: HEAD },
        color: "#eef2f5",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: length } },
        child: { part: "head", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: width,
        length: neck,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "head", align: { y: "max" } },
        width,
        depth: HEAD,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
