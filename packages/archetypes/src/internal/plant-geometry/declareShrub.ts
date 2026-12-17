import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../nature/AutoMovieArchetypeShrub";
import { SHRUB_PROPORTIONS } from "./SHRUB_PROPORTIONS";

/**
 * Three stems, each with a third of the crown's ellipsoid, under one unbroken
 * skin over the thirds.
 */
export function declareShrub(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeShrub.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShrub.Affordance,
  AutoMovieArchetypeShrub.Dimension
> {
  const { height, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeShrub.Dimension, number>
  >;
  const { crownBase, stemFoot, stemHeart, stemRadius } = SHRUB_PROPORTIONS;
  const color: string = "#2f5a2a";
  const base: number = crownBase * height;
  const middle: number = (base + height) / 2;
  const across: number = width / 2;
  const thirds = [0, 1, 2].map((k) => ({
    k,
    stem: `stem-${k}`,
    crown: `crown-${k}`,
    turn: { y: 60 + 120 * k },
  }));
  return {
    id,
    name: "shrub",
    dimensions,
    parts: [
      ...thirds.flatMap(({ stem, crown, turn }): IAutoMovieModelElement[] => [
        {
          id: crown,
          color,
          opacity: 0,
          shape: {
            type: "ellipsoid",
            radii: { x: across, y: (height - base) / 2, z: across },
            latitudes: 6,
            longitudes: 6,
            arc: { from: 30, to: 150 },
          },
        },
        {
          id: stem,
          color: "#6b5a3e",
          shape: {
            type: "strut",
            radius: stemRadius * width,
            from: { part: null, turn, reach: { z: stemFoot * across } },
            to: {
              part: null,
              turn,
              reach: { y: middle, z: stemHeart * across },
            },
          },
        },
      ]),
      {
        id: "crown",
        color,
        shape: {
          type: "skin",
          tubes: [
            {
              type: "cover",
              parts: thirds.map(({ crown }) => crown),
              bones: thirds.map(({ stem }) => stem),
            },
          ],
        },
      },
    ],
    connections: thirds.map(({ crown, turn }) => ({
      parent: { part: null, turn, reach: { y: middle } },
      child: { part: crown },
    })),
    joints: thirds.map(
      ({
        k,
        stem,
        crown,
      }): IAutoMovieModelJoint<AutoMovieArchetypeShrub.Affordance> => ({
        id: `stem${k}`,
        kind: "hinge",
        at: {
          part: stem,
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        carries: [stem, crown],
        rides: null,
        travel: 90,
        reverse: 90,
      }),
    ),
    physics: { mass, material: "wood" },
  };
}
