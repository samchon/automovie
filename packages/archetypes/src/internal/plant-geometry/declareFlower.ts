import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../nature/AutoMovieArchetypeFlower";
import { FLOWER_PROPORTIONS } from "./FLOWER_PROPORTIONS";

/**
 * An upright stem to a bloom of rays under a disc, tilted 45 degrees toward
 * `+Z` with its top edge at `height`, and kite-shaped leaves round the stem's
 * foot.
 */
export function declareFlower(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeFlower.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFlower.Affordance,
  AutoMovieArchetypeFlower.Dimension
> {
  const { height, bloom, leaf, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeFlower.Dimension, number>
  >;
  const {
    leaves,
    disc,
    discThickness,
    rayThickness,
    stemRadius,
    leafThickness,
    leafWidth,
    leafWidest,
    leafRise,
  } = FLOWER_PROPORTIONS;
  const half: number = (leafWidth * leaf) / 2;
  const ids: readonly string[] = Array.from(
    { length: leaves },
    (_, k) => `leaf-${k}`,
  );
  return {
    id,
    name: "flower",
    dimensions,
    parts: [
      {
        id: "stem",
        color: "#4f7a35",
        shape: {
          type: "cylinder",
          radius: stemRadius,
          height: height - (bloom / 2) * Math.SQRT1_2,
        },
      },
      {
        id: "rays",
        color: "#f4f2ea",
        shape: { type: "cylinder", radius: bloom / 2, height: rayThickness },
      },
      {
        id: "disc",
        color: "#e3b318",
        shape: {
          type: "cylinder",
          radius: (disc * bloom) / 2,
          height: discThickness,
        },
      },
      ...ids.map(
        (part): IAutoMovieModelElement => ({
          id: part,
          color: "#4f7a35",
          shape: {
            type: "extrusion",
            outer: [
              { x: 0, y: stemRadius },
              { x: half, y: leafWidest * leaf },
              { x: 0, y: leaf },
              { x: -half, y: leafWidest * leaf },
            ],
            depth: leafThickness,
          },
        }),
      ),
    ],
    connections: [
      { parent: { part: null }, child: { part: "stem", align: { y: "min" } } },
      {
        parent: {
          part: "stem",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 1 } },
        },
        child: { part: "rays", align: { y: "min" } },
      },
      {
        parent: { part: "rays", align: { y: "max" } },
        child: { part: "disc", align: { y: "min" } },
      },
      ...ids.map(
        (part, k): IAutoMovieModelConnection => ({
          parent: { part: null, turn: { y: (360 * k) / leaves } },
          child: { part, align: { z: "max" }, turn: { x: leafRise - 90 } },
        }),
      ),
    ],
    joints: [
      {
        id: "stem",
        kind: "hinge",
        at: {
          part: "stem",
          align: { y: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["stem", "rays", "disc"],
        rides: null,
        travel: 90,
        reverse: 90,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
