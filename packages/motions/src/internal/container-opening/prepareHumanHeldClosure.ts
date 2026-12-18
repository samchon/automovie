import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { HELD_CLOSURE } from "./HELD_CLOSURE";

/** Guide a held lid or cap while the other hand keeps the container. */
export function prepareHumanHeldClosure(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IClosureCourse>,
  vessel: string,
  closure: string,
  family: "openJar" | "openBottle",
): ReturnType<typeof HELD_CLOSURE> {
  const { frame, side, steady, loosened, lifted }: AutoMovieMotionHumanUtensilTasks.IClosureCourse =
    context.params;
  return HELD_CLOSURE(context, {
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
  });
}
