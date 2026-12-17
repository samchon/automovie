import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../architecture/structure/AutoMovieArchetypeSwing";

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
  const span: number = seatWidth + 0.6;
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
          from: { part: null, offset: { x: -span / 2 } },
          to: { part: null, offset: { x: -span / 2, y: pivot } },
        },
      },
      {
        id: "leftPost",
        color,
        shape: {
          type: "strut",
          radius: 0.04,
          from: { part: null, offset: { x: span / 2 } },
          to: { part: null, offset: { x: span / 2, y: pivot } },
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
        depth: 2 * pivot,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
