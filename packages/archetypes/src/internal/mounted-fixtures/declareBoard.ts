import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { touching } from "../contact-surfaces/touching";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";

/**
 * A board flat on the wall with its bottom edge at `mount`, and a tray along
 * that edge where it has one.
 */
export function declareBoard(
  form: AutoMovieArchetypeBoard.IForm,
  params: AutoMovieArchetypeBoard.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoard.Affordance, Dimension> {
  const width: Quantity = { dimension: "width" };
  const height: Quantity = { dimension: "height" };
  const depth: Quantity = { dimension: "depth" };
  const foot = {
    part: null,
    offset: { y: { dimension: "mount" } },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind ?? form.name,
    name: form.name,
    draw,
    parts: [
      {
        id: "board",
        color: params.colors?.board ?? form.color,
        shape: { type: "box", width, height, depth },
      },
      ...(form.tray
        ? [
            {
              id: "tray",
              color: params.colors?.tray ?? FIXTURE_COLORS.board.tray,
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
    // The tray's back half holds the board's lower edge.
    fits: form.tray
      ? [{ parts: ["board", "tray"], depth: { operator: "*", left: 0.5, right: { dimension: "trayHeight" } } }]
      : [],
    connections: [
      {
        parent: foot,
        child: { part: "board", align: { y: "min", z: "min" } },
      },
      ...(form.tray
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
        at: {
          part: "board",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: height,
      },
      ...(form.tray
        ? [
            {
              id: "top" as const,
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
