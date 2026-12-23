import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BOARD_BANDS } from "./BOARD_BANDS";
import { BOARD_SIZES } from "./BOARD_SIZES";
import { BOARD_TRAY_HEIGHT } from "./BOARD_TRAY_HEIGHT";
import { BOARD_UNITS } from "./BOARD_UNITS";
import { declareBoard } from "./declareBoard";

type Dimension = AutoMovieArchetypeBoard.Dimension;

/** A board may stand on the floor's line. */
const MOUNT: IAutoMovieModelLimit<Dimension> = {
  unit: "m",
  required: true,
  minimum: 0,
  maximum: null,
  source: "The board's bottom edge hangs at or above the floor.",
};

/** Declare a whiteboard, a blackboard or a notice board. */
export function createBoardArchetype(
  params: AutoMovieArchetypeBoard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoard.Affordance, Dimension> {
  const { kind, location, id, size, source, ...given } = params;
  const option = (
    name: AutoMovieArchetypeBoard.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    limits: {
      mass: authoredLimit("kg", "The board has a weight."),
      ...(name === "whiteboard" ? {} : { mount: MOUNT }),
      ...(name === "noticeBoard"
        ? {}
        : { trayHeight: authoredLimit("m", "The tray has a front.") }),
    },
    choices: {
      source: specimenChoice<Dimension>(
        source,
        BOARD_BANDS[name],
        BOARD_UNITS,
        { mount: MOUNT },
        {
          fixes: ["width", "height"],
          choices: {
            size: {
              value: size,
              options: Object.fromEntries(
                Object.entries(BOARD_SIZES[name]).map(([row, figures]) => [
                  row,
                  { figures },
                ]),
              ),
            },
          },
        },
      ),
    },
  });

  return declareBoard(kind, location, id, {
    family: "board",
    units: BOARD_UNITS,
    seed,
    fixed:
      kind === "noticeBoard"
        ? given
        : { trayHeight: BOARD_TRAY_HEIGHT, ...given },
    choices: {
      kind: {
        value: kind,
        options: {
          whiteboard: option("whiteboard"),
          blackboard: option("blackboard"),
          noticeBoard: option("noticeBoard"),
        },
      },
    },
  });
}
