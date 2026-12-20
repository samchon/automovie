import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { BOARD_BANDS } from "./BOARD_BANDS";
import { BOARD_SIZES } from "./BOARD_SIZES";
import { BOARD_UNITS } from "./BOARD_UNITS";
import { declareBoard } from "./declareBoard";

type Dimension = AutoMovieArchetypeBoard.Dimension;

const DEFAULT_SIZE: Readonly<
  Record<AutoMovieArchetypeBoard.Kind, AutoMovieArchetypeBoard.Size>
> = {
  whiteboard: "24x36-7/16",
  blackboard: "2x3ft",
  noticeBoard: "3x5ft",
};

const positiveLimit = (
  unit: "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a whiteboard, a blackboard or a notice board. */
export function createBoardArchetype(
  params: AutoMovieArchetypeBoard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoard.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.tray !== undefined) fixed.tray = params.tray;
  if (params.mount !== undefined) fixed.mount = params.mount;
  if (params.mass !== undefined) fixed.mass = params.mass;

  const option = (
    kind: AutoMovieArchetypeBoard.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    bands: BOARD_BANDS[kind],
    limits: {
      mass: positiveLimit("kg", `Author-supplied ${kind} mass`),
    },
    choices: {
      size: {
        value:
          params.size ?? (seed === undefined ? DEFAULT_SIZE[kind] : undefined),
        options: Object.fromEntries(
          Object.entries(BOARD_SIZES[kind]).map(([size, figures]) => [
            size,
            { figures },
          ]),
        ),
      },
    },
  });

  return declareBoard(params.kind, params.location, params.id, {
    family: "board",
    units: BOARD_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          whiteboard: option("whiteboard"),
          blackboard: option("blackboard"),
          noticeBoard: option("noticeBoard"),
        },
      },
    },
  });
}
