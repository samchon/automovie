import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { BOARD_CHOP } from "./BOARD_CHOP";

/**
 * Move the held knife above the board, down to it and clear again.
 *
 * @see https://ext.vt.edu/content/pubs_ext_vt_edu/en/FST/FST-268/FST-268.html
 */
export function prepareHumanBoardChop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IChopOnBoard>,
): ReturnType<typeof BOARD_CHOP> {
  const { knife, side, board, raised, cut, clear }: AutoMovieMotionHumanHousehold.IChopOnBoard =
    context.params;
  return BOARD_CHOP(context, {
    operands: [
      {
        type: "custodyMove",
        props: {
          prop: knife,
          lead: side,
          frame: board,
          path: [
            { time: "raised", pose: raised },
            { time: "cut", pose: cut },
            { time: "end", pose: clear },
          ],
        },
      },
    ],
  });
}
