import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { HELD_CLOSURE } from "./HELD_CLOSURE";
import type { HeldClosurePhase } from "./HeldClosurePhase";

/** Guide a held lid or cap while maintaining the container's support. */
export function prepareHumanHeldClosure(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IClosureCourse>,
  vessel: string,
  closure: string,
  family: "openJar" | "openBottle",
): ReturnType<typeof HELD_CLOSURE> {
  const { frame, side, steady, loosened, lifted, turnSeconds, liftSeconds } =
    context.params;
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<HeldClosurePhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "turn", length: turnSeconds, fixed: true, event: false },
        { name: "loosened", length: liftSeconds, fixed: true },
        { name: "opened", length: 0, fixed: true },
      ],
    });
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<HeldClosurePhase | "start" | "end"> = timed.value;
  return withContactWarnings(
    HELD_CLOSURE(context, {
      clocks: [phases],
      family,
      operands: [
        {
          type: "custodyCarry",
          props: { prop: vessel, sides: [steady], start: "start", end: "end" },
        },
        {
          type: "custodyMove",
          props: {
            prop: closure,
            lead: side,
            frame,
            path: [
              { time: "loosened", pose: loosened },
              { time: "opened", pose: lifted },
            ],
          },
        },
      ],
    }),
    timed,
  );
}
