import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const base: number = law([{ factor: crownBase, powers: { height: 1 } }], {
    height,
  });
  const middle: number = law(
    [
      { factor: 0.5, powers: { base: 1 } },
      { factor: 0.5, powers: { height: 1 } },
    ],
    { base, height },
  );
  const across: number = law([{ factor: 0.5, powers: { width: 1 } }], {
    width,
  });
  const half: number = law(
    [
      { factor: 0.5, powers: { height: 1 } },
      { factor: -0.5, powers: { base: 1 } },
    ],
    { base, height },
  );
  const thickness: number = law(
    [{ factor: stemRadius, powers: { width: 1 } }],
    { width },
  );
  const root: number = law([{ factor: stemFoot, powers: { across: 1 } }], {
    across,
  });
  const heart: number = law([{ factor: stemHeart, powers: { across: 1 } }], {
    across,
  });
  const thirds = [0, 1, 2].map((k) => ({
    stem: `stem-${k}`,
    third: `third-${k}`,
  }));
  return {
    id,
    name: "shrub",
    dimensions,
    parts: [
      {
        id: "third",
        color,
        opacity: 0,
        shape: {
          type: "ellipsoid",
          radii: { x: across, y: half, z: across },
          latitudes: 6,
          longitudes: 6,
          arc: { from: 30, to: 150 },
        },
      },
      {
        id: "stem",
        color: "#6b5a3e",
        shape: {
          type: "strut",
          radius: thickness,
          from: { part: null, reach: { z: root } },
          to: { part: null, reach: { y: middle, z: heart } },
        },
      },
      {
        id: "crown",
        color,
        shape: {
          type: "skin",
          tubes: [
            {
              type: "cover",
              parts: thirds.map(({ third }) => third),
              bones: thirds.map(({ stem }) => stem),
            },
          ],
        },
      },
    ],
    // Three stems a third of a turn apart, the first at 60 degrees.
    repeats: [
      {
        parts: ["third", "stem"],
        at: { part: null, turn: { y: 60 } },
        course: { type: "circle" },
        count: 3,
        joints: [
          {
            id: "stem",
            kind: "hinge",
            at: {
              part: "stem",
              align: { y: "min" },
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            carries: ["stem", "third"],
            rides: null,
            travel: 90,
            reverse: 90,
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, reach: { y: middle } },
        child: { part: "third" },
      },
    ],
    physics: { mass, material: "wood" },
  };
}
