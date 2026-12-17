import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../gym/AutoMovieArchetypeTightrope";
import { TIGHTROPE_POST } from "./TIGHTROPE_POST";

/** A level wire along X between two posts that stand just outside its span. */
export function declareTightrope(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeTightrope.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const { height, span, diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTightrope.Dimension, number>
  >;
  const posts = [
    { id: "post-left", x: span / 2 + TIGHTROPE_POST },
    { id: "post-right", x: -span / 2 - TIGHTROPE_POST },
  ] as const;
  return {
    id,
    name: "tightrope",
    dimensions,
    parts: [
      {
        id: "wire",
        color: "#c8c3b8",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: -span / 2, y: height } },
          to: { part: null, offset: { x: span / 2, y: height } },
        },
      },
      ...posts.map(
        (post): IAutoMovieModelElement => ({
          id: post.id,
          color: "#6b5a46",
          shape: {
            type: "strut",
            radius: TIGHTROPE_POST,
            from: { part: null, offset: { x: post.x } },
            to: { part: null, offset: { x: post.x, y: height + 0.1 } },
          },
        }),
      ),
    ],
    sites: [
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "wire",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        length: span,
        aperture: diameter,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
