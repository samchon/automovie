import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { BOARD_CHOP } from "./BOARD_CHOP";
import type { BoardChopPhase } from "./BoardChopPhase";

/**
 * Guide the blade material point over the board's authored contact course.
 *
 * @see https://ext.vt.edu/content/pubs_ext_vt_edu/en/FST/FST-268/FST-268.html
 */
export function prepareHumanBoardChop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IChopOnBoard>,
): ReturnType<typeof BOARD_CHOP> {
  const {
    knife, side, board, raised, cut, clear, raiseSeconds, cutSeconds,
    liftSeconds,
  }: AutoMovieMotionHumanHousehold.IChopOnBoard = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    BoardChopPhase | "start" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "raise", length: raiseSeconds, fixed: true, event: false },
        { name: "raised", length: cutSeconds, fixed: true },
        { name: "cut", length: liftSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  return withContactWarnings(
    BOARD_CHOP(context, {
      clocks: [timing.value],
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
      interrupts: HOUSEHOLD_END_CUT,
    }),
    timing,
  );
}
