import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { BOARD_BANDS } from "./BOARD_BANDS";
import { BOARD_SIZES } from "./BOARD_SIZES";
import { BOARD_UNITS } from "./BOARD_UNITS";
import { declareBoard } from "./declareBoard";

type Dimension = AutoMovieArchetypeBoard.Dimension;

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
      mass: authoredLimit("kg", `Author-supplied ${kind} mass`),
    },
    choices: {
      size: {
        value: params.size,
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
