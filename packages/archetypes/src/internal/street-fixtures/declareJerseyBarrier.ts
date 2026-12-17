import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeJerseyBarrier } from "../../architecture/structure/AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { JERSEY_BARRIER_LOWER_FACE } from "./JERSEY_BARRIER_LOWER_FACE";

/**
 * Three blocks on each other: the vertical curb, the sloped lower face at its
 * mean depth and the upper face at the top's depth.
 */
export function declareJerseyBarrier(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeJerseyBarrier.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJerseyBarrier.Affordance,
  AutoMovieArchetypeJerseyBarrier.Dimension
> {
  const { length, height, width, top, curb, lowerFace, massPerMetre } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeJerseyBarrier.Dimension, number>
    >;
  const slope: number = Math.tan(
    JERSEY_BARRIER_LOWER_FACE * AutoMovieArchetypeUnits.DEGREE,
  );
  const color: string = "#b5b2aa";
  return {
    id,
    name: "concrete barrier",
    dimensions,
    parts: [
      {
        id: "curb",
        color,
        shape: { type: "box", width: length, height: curb, depth: width },
      },
      {
        id: "lower",
        color,
        shape: {
          type: "box",
          width: length,
          height: lowerFace,
          depth: width - lowerFace / slope,
        },
      },
      {
        id: "upper",
        color,
        shape: {
          type: "box",
          width: length,
          height: height - curb - lowerFace,
          depth: top,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "curb", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "curb", align: { y: "max" } },
        child: { part: "lower", align: { y: "min" } },
      },
      {
        parent: { part: "lower", align: { y: "max" } },
        child: { part: "upper", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "upper", align: { y: "max" } },
        width: length,
        depth: top,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "upper", align: { y: "max", z: "max" } },
        length,
      },
    ],
    physics: {
      massPer: { metre: massPerMetre, part: "curb", along: "x" },
      material: "concrete",
    },
  };
}
