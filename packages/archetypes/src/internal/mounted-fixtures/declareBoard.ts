import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { touching } from "../contact-surfaces/touching";
import { BOARD_NAMES } from "./BOARD_NAMES";

/**
 * A board flat on the wall with its bottom edge at `mount`, and for a writing
 * board a tray along that edge.
 */
export function declareBoard(
  kind: AutoMovieArchetypeBoard.Kind,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoard.Affordance, Dimension> {
  const width: Quantity = { dimension: "width" };
  const height: Quantity = { dimension: "height" };
  const depth: Quantity = { dimension: "depth" };
  const hasTray: boolean = kind !== "noticeBoard";
  const foot = {
    part: null,
    offset: { y: { dimension: "mount" } },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? kind,
    name: BOARD_NAMES[kind],
    draw,
    parts: [
      {
        id: "board",
        color: COLORS[kind],
        shape: { type: "box", width, height, depth },
      },
      ...(hasTray
        ? [
            {
              id: "tray",
              color: "#b9bec4",
              shape: {
                type: "box" as const,
                width,
                height: { dimension: "trayHeight" as const },
                depth: { dimension: "tray" as const },
              },
            },
          ]
        : []),
    ],
    connections: [
      {
        parent: foot,
        child: { part: "board", align: { y: "min", z: "min" } },
      },
      ...(hasTray
        ? [
            {
              parent: foot,
              child: { part: "tray", align: { z: "min" as const } },
            },
          ]
        : []),
    ],
    sites: touching([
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
      ...(hasTray
        ? [
            {
              id: "top" as const,
              kind: "ledge" as const,
              at: {
                part: "tray",
                align: { y: "max" as const, z: "max" as const },
              },
              length: width,
            },
          ]
        : []),
    ]),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeBoard.Dimension;

type Quantity = IAutoMovieModelDeclaration.IQuantity<Dimension>;

const COLORS: Readonly<Record<AutoMovieArchetypeBoard.Kind, string>> = {
  whiteboard: "#f7f7f7",
  blackboard: "#2f4f3f",
  noticeBoard: "#b98a5a",
};
