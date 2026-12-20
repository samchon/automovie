import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";

/**
 * The take-off board, its far edge on the origin, and the sand beyond it, both
 * sunk flush with the runway.
 */
export function declareJumpPit(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeJumpPit.Dimension>,
  params: AutoMovieArchetypeJumpPit.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJumpPit.Affordance,
  AutoMovieArchetypeJumpPit.Dimension
> {
  const boardLength = { dimension: "boardLength" } as const;
  const boardWidth = { dimension: "boardWidth" } as const;
  const gap = { dimension: "gap" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  // The sand runs from the gap's far side to the reach.
  const length = ({ operator: "+", left: { dimension: "reach" }, right: { operator: "*", left: { dimension: "gap" }, right: -1 } } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "jumpPit",
    name: "long jump pit",
    draw,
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
          height: params.sandDepth,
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
