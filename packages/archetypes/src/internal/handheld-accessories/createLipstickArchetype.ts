import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLipstick } from "../../props/equipment/AutoMovieArchetypeLipstick";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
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
  // The case ends where the bullet, which tops the drawn length, comes out of
  // it, and the bullet is narrower than the case.
  const casing: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -GROOMING_PROP_DRAW_BULLET },
      ],
    },
    { length },
  );
  const bullet: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.3, powers: { width: 1 } }] },
    { width },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: GROOMING_PROP_DRAW_NAMES.lipstick,
    dimensions: dimensions.value,
    parts: [
      {
        id: "case",
        shape: {
          type: "strut",
          radius: sumArchetypeTerms([0.5, width]),
          from: { part: null },
          to: { part: null, offset: { z: casing } },
        },
        color: "#1d1f22",
      },
      {
        id: "bullet",
        shape: {
          type: "strut",
          radius: bullet,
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
    stands: true,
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
