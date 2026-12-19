import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { TIGHTROPE_POST } from "./TIGHTROPE_POST";

/** A level wire along X between two posts that stand just outside its span. */
export function declareTightrope(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeTightrope.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTightrope.Dimension, number>
  >;
  const { height, span, diameter, mass } = values;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeTightrope.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const end: number = sum({ factor: 0.5, powers: { span: 1 } });
  const posts = [
    { id: "post-left", end: "max", out: TIGHTROPE_POST },
    { id: "post-right", end: "min", out: -TIGHTROPE_POST },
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
          radius: sum({ factor: 0.5, powers: { diameter: 1 } }),
          from: {
            part: null,
            offset: { x: sum({ factor: -0.5, powers: { span: 1 } }), y: height },
          },
          to: { part: null, offset: { x: end, y: height } },
        },
      },
      ...posts.map((post): IAutoMovieModelElement => {
        // A post stands one post radius outside the wire's end and rises 0.1 m
        // above it, from the floor.
        const head = {
          part: "wire",
          align: { y: post.end },
          axes: "model",
          offset: { x: post.out, y: 0.1 },
        } as const;
        return {
          id: post.id,
          color: "#6b5a46",
          shape: {
            type: "strut",
            radius: TIGHTROPE_POST,
            from: {
              part: null,
              cast: {
                from: head,
                toward: { x: 0, y: -1, z: 0 },
                stop: { plane: { part: null } },
              },
            },
            to: head,
          },
        };
      }),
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
