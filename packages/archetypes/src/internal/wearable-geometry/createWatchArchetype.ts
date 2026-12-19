import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeWatch } from "../../models/props/instrument/AutoMovieArchetypeWatch";
import type { IWornPropDrawParams } from "./IWornPropDrawParams";
import { WORN_PROP_DRAW_STRAP } from "./WORN_PROP_DRAW_STRAP";
import { WORN_PROP_DRAW_THIN } from "./WORN_PROP_DRAW_THIN";
import { drawWearable } from "./drawWearable";

/** A wristwatch resting dial up, its case on the middle of a strap laid along Z. */
export function createWatchArchetype(
  params: Omit<IWornPropDrawParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWatch.Affordance,
  AutoMovieArchetypeWatch.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawWearable("watch", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { width, height, depth, mass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeWatch.Dimension, number>
  >;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "watch",
    dimensions: dimensions.value,
    parts: [
      {
        id: "strap",
        shape: {
          type: "box",
          width: WORN_PROP_DRAW_STRAP,
          height: WORN_PROP_DRAW_THIN,
          depth,
        },
        color: "#2c2f33",
      },
      {
        id: "case",
        shape: { type: "box", width, height, depth: width },
        color: "#b9bcc0",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "strap", align: { y: "min" } } },
      {
        parent: { part: "strap", align: { y: "max" } },
        child: { part: "case", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "case",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: width,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "case", align: { y: "max" } },
        width,
        depth: width,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "strap",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  });
}
