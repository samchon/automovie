import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeHat } from "../../props/equipment/AutoMovieArchetypeHat";
import type { IWornPropDrawParams } from "./IWornPropDrawParams";
import { WORN_PROP_DRAW_THIN } from "./WORN_PROP_DRAW_THIN";
import { drawWearable } from "./drawWearable";

/** A hat standing on its round brim, the crown toward `+Y`. */
export function createHatArchetype(
  params: Omit<IWornPropDrawParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHat.Affordance,
  AutoMovieArchetypeHat.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawWearable("hat", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, height, depth, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeHat.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "hat",
    dimensions: dimensions.value,
    parts: [
      {
        id: "brim",
        shape: {
          type: "strut",
          radius: width / 2,
          from: { part: null },
          to: { part: null, offset: { y: WORN_PROP_DRAW_THIN } },
        },
        color: "#3a3d42",
      },
      {
        id: "crown",
        shape: {
          type: "strut",
          radius: depth / 2,
          from: { part: "brim", align: { y: "max" } },
          to: { part: null, offset: { y: height } },
        },
        color: "#3a3d42",
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "brim",
          offset: { x: 0.02 - width / 2 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: WORN_PROP_DRAW_THIN,
      },
      // The crown's inside top, which rests on the head.
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "crown",
          align: { y: "max" },
          offset: { y: -WORN_PROP_DRAW_THIN },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
