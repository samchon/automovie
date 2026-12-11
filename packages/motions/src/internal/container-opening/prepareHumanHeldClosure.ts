import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type {
  AutoMovieMotionHumanUtensilTasks,
} from "../../tasks/AutoMovieMotionHumanUtensilTasks";

/** Guide a held lid or cap while maintaining the container's support. */
export function prepareHumanHeldClosure(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IClosureCourse>,
  vessel: string,
  closure: string,
  family: "openJar" | "openBottle",
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { frame, side, steady, loosened, lifted, turnSeconds, liftSeconds } =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "turn" | "loosened" | "opened" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "turn", length: turnSeconds, fixed: true, event: false },
        { name: "loosened", length: liftSeconds, fixed: true },
        { name: "opened", length: 0, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: vessel,
        sides: [steady],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: closure,
        lead: side,
        frame,
        path: [
          { time: "loosened", pose: loosened },
          { time: "opened", pose: lifted },
        ],
      }),
    ],
    decisive: "opened",
    family,
  });
}
