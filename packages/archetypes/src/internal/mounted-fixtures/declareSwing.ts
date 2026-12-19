import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";

/** A crossbeam on two posts, with the ground the seat swings over. */
export function declareSwing(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSwing.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSwing.Affordance,
  AutoMovieArchetypeSwing.Dimension
> {
  const { pivot, seatWidth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeSwing.Dimension, number>
  >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const span: number = law(
    [{ factor: 1, powers: { seatWidth: 1 } }, { factor: 0.6 }],
    { seatWidth },
  );
  const right: number = law([{ factor: -0.5, powers: { span: 1 } }], { span });
  const left: number = law([{ factor: 0.5, powers: { span: 1 } }], { span });
  const color: string = "#2d6a4f";
  return {
    id,
    name: "swing",
    dimensions,
    parts: [
      {
        id: "rightPost",
        color,
        shape: {
          type: "strut",
          radius: 0.04,
          from: { part: null, offset: { x: right } },
          to: { part: null, offset: { x: right, y: pivot } },
        },
      },
      {
        id: "leftPost",
        color,
        shape: {
          type: "strut",
          radius: 0.04,
          from: { part: null, offset: { x: left } },
          to: { part: null, offset: { x: left, y: pivot } },
        },
      },
      {
        id: "beam",
        color,
        shape: {
          type: "strut",
          radius: 0.05,
          from: { part: "rightPost", align: { y: "max" } },
          to: { part: "leftPost", align: { y: "max" } },
        },
      },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: span,
        // The documented swing: twice the pivot height along Z.
        depth: law([{ factor: 2, powers: { pivot: 1 } }], { pivot }),
      },
    ],
    physics: { mass, material: "steel" },
  };
}
