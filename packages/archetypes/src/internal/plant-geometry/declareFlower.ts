import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { height, bloom, leaf });
  const half: number = law([
    { factor: 0.5 * leafWidth, powers: { leaf: 1 } },
  ]);
  const mirrored: number = law([
    { factor: -0.5 * leafWidth, powers: { leaf: 1 } },
  ]);
  const widest: number = law([{ factor: leafWidest, powers: { leaf: 1 } }]);
  const radius: number = law([{ factor: 0.5, powers: { bloom: 1 } }]);
  const centre: number = law([{ factor: 0.5 * disc, powers: { bloom: 1 } }]);
  const stem: number = law([
    { factor: 1, powers: { height: 1 } },
    { factor: -0.5 * Math.SQRT1_2, powers: { bloom: 1 } },
  ]);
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
          height: stem,
        },
      },
      {
        id: "rays",
        color: "#f4f2ea",
        shape: { type: "cylinder", radius, height: rayThickness },
      },
      {
        id: "disc",
        color: "#e3b318",
        shape: {
          type: "cylinder",
          radius: centre,
          height: discThickness,
        },
      },
      {
        id: "leaf",
        color: "#4f7a35",
        shape: {
          type: "extrusion",
          outer: [
            { x: 0, y: stemRadius },
            { x: half, y: widest },
            { x: 0, y: leaf },
            { x: mirrored, y: widest },
          ],
          depth: leafThickness,
        },
      },
    ],
    repeats: [{ parts: ["leaf"], course: { type: "circle" }, count: leaves }],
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
      {
        parent: { part: null },
        child: { part: "leaf", align: { z: "max" }, turn: { x: leafRise - 90 } },
      },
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
