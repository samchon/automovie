import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeBoard } from "../../models/architecture/structure/AutoMovieArchetypeBoard";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { BOARD_BANDS } from "./BOARD_BANDS";
import { BOARD_SIZES } from "./BOARD_SIZES";
import { BOARD_UNITS } from "./BOARD_UNITS";
import type { IBoardChoices } from "./IBoardChoices";
import { declareBoard } from "./declareBoard";

/** Draw and compile a whiteboard, a blackboard or a notice board. */
export function createBoardArchetype(
  params: AutoMovieArchetypeBoard.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBoard.Affordance,
  AutoMovieArchetypeBoard.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeBoard.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBoard.Dimension> => ({
    bands: BOARD_BANDS[kind],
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
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBoard.Dimension,
    IBoardChoices
  >({
    family: "board",
    units: BOARD_UNITS,
    seed,
    fixed: params,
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
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBoard(dimensions.value, params.id));
}
