import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equine/AutoMovieArchetypeGroomingBrush";
import { GROOMING_BRUSH_BACK } from "./GROOMING_BRUSH_BACK";
import { GROOMING_BRUSH_MASS } from "./GROOMING_BRUSH_MASS";

/** A wooden back on a block of bristles, its length along Z. */
export function declareGroomingBrush(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGroomingBrush.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGroomingBrush.Affordance,
  AutoMovieArchetypeGroomingBrush.Dimension
> {
  const { length, width, bristle } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeGroomingBrush.Dimension, number>
  >;
  return {
    id,
    name: "body brush",
    dimensions,
    parts: [
      {
        id: "bristles",
        color: "#c9b48a",
        shape: { type: "box", width, height: bristle, depth: length },
      },
      {
        id: "back",
        color: "#7a4a2a",
        shape: {
          type: "box",
          width,
          height: GROOMING_BRUSH_BACK,
          depth: length,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "bristles", align: { y: "min" } },
      },
      {
        parent: { part: "bristles", align: { y: "max" } },
        child: { part: "back", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: { part: "back", align: { y: "max" } },
        grip: "power",
        aperture: GROOMING_BRUSH_BACK,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bristles",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: GROOMING_BRUSH_MASS, material: "wood" },
  };
}
