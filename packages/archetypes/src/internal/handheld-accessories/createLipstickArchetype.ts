import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLipstick } from "../../props/equipment/AutoMovieArchetypeLipstick";
import { GROOMING_PROP_DRAW_BULLET } from "./GROOMING_PROP_DRAW_BULLET";
import { GROOMING_PROP_DRAW_NAMES } from "./GROOMING_PROP_DRAW_NAMES";
import type { IGroomingPropDrawParams } from "./IGroomingPropDrawParams";
import { drawCareItem } from "./drawCareItem";

/** A lipstick case lying along `+Z`, its bullet out of its far end. */
export function createLipstickArchetype(
  params: Pick<
    IGroomingPropDrawParams,
    "id" | "length" | "width" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLipstick.Affordance,
  AutoMovieArchetypeLipstick.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawCareItem("lipstick", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { length, width, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeLipstick.Dimension, number>
  >;
  const casing: number = length - GROOMING_PROP_DRAW_BULLET;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.lipstick,
    dimensions: dimensions.value,
    parts: [
      {
        id: "case",
        shape: {
          type: "strut",
          radius: width / 2,
          from: { part: null, offset: { y: width / 2 } },
          to: { part: null, offset: { y: width / 2, z: casing } },
        },
        color: "#1d1f22",
      },
      {
        id: "bullet",
        shape: {
          type: "strut",
          radius: width * 0.3,
          from: { part: "case", align: { y: "max" } },
          to: {
            part: "case",
            align: { y: "max" },
            offset: { y: GROOMING_PROP_DRAW_BULLET },
          },
        },
        color: "#b22234",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "case",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
        length: casing,
      },
      {
        id: "face",
        kind: "surface",
        direction: "along",
        at: {
          part: "bullet",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
