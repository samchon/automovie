import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";

/**
 * The take-off board, its far edge on the origin, and the sand beyond it, both
 * sunk flush with the runway.
 */
export function declareJumpPit(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeJumpPit.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpPit.Affordance,
  AutoMovieArchetypeJumpPit.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeJumpPit.Dimension, number>
  >;
  const { boardLength, boardWidth, gap, width, mass } = values;
  // The sand runs from the gap's far side to the reach.
  const length: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { reach: 1 } },
        { factor: -1, powers: { gap: 1 } },
      ],
    },
    values,
  );
  return {
    id,
    name: "long jump pit",
    dimensions,
    parts: [
      {
        id: "board",
        color: "#f2f2ee",
        shape: {
          type: "box",
          width: boardLength,
          height: AutoMovieArchetypeJumpPit.BOARD_DEPTH,
          depth: boardWidth,
        },
      },
      {
        id: "sand",
        color: "#d8c08a",
        shape: {
          type: "box",
          width,
          height: AutoMovieArchetypeJumpPit.SAND_DEPTH,
          depth: length,
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "board", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: null, offset: { z: gap } },
        child: { part: "sand", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      {
        id: "board",
        kind: "surface",
        at: { part: "board", align: { y: "max" } },
        width: boardLength,
        depth: boardWidth,
      },
      {
        id: "sand",
        kind: "surface",
        at: { part: "sand", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
