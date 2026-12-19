import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { BOARD_ESTIMATES } from "./BOARD_ESTIMATES";
import { BOARD_NAMES } from "./BOARD_NAMES";
import type { IBoardChoices } from "./IBoardChoices";

/**
 * A board flat on the wall with its bottom edge at `mount`, and for a writing
 * board a tray along that edge.
 */
export function declareBoard(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBoard.Dimension,
    IBoardChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBoard.Affordance,
  AutoMovieArchetypeBoard.Dimension
> {
  const { kind, size } = dimensions.choices;
  const { tray, mount } = dimensions.values;
  const { width, height, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBoard.Dimension, number>
  >;
  const foot = { part: null, offset: { y: mount ?? 0 } } as const;
  return {
    id,
    name: `${BOARD_NAMES[kind]} ${size}`,
    dimensions,
    parts: [
      {
        id: "board",
        color: COLORS[kind],
        shape: { type: "box", width, height, depth },
      },
      ...(tray === undefined
        ? []
        : [
            {
              id: "tray",
              color: "#b9bec4",
              shape: {
                type: "box" as const,
                width,
                height: BOARD_ESTIMATES.lip,
                depth: tray,
              },
            },
          ]),
    ],
    connections: [
      {
        parent: foot,
        child: { part: "board", align: { y: "min", z: "min" } },
      },
      ...(tray === undefined
        ? []
        : [
            {
              parent: foot,
              child: { part: "tray", align: { z: "min" as const } },
            },
          ]),
    ],
    sites: [
      {
        id: "face",
        kind: "surface",
        at: {
          part: "board",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: height,
      },
      ...(tray === undefined
        ? []
        : [
            {
              id: "tray" as const,
              kind: "ledge" as const,
              at: {
                part: "tray",
                align: { y: "max" as const, z: "max" as const },
              },
              length: width,
            },
          ]),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

const COLORS: Readonly<Record<AutoMovieArchetypeBoard.Kind, string>> = {
  whiteboard: "#f7f7f7",
  blackboard: "#2f4f3f",
  noticeBoard: "#b98a5a",
};
