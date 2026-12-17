import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { EVERYDAY_SEATED_HOLD } from "./EVERYDAY_SEATED_HOLD";

/** Place the asked turn, gaze and tilt over the seat on one clock. */
export function everydaySeatedHold(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISeatedHold>,
): ReturnType<typeof EVERYDAY_SEATED_HOLD> {
  const {
    rise,
    hold,
    fall,
    yaw,
    gaze,
    tilt,
  }: AutoMovieMotionHumanEveryday.ISeatedHold = context.params;
  return EVERYDAY_SEATED_HOLD(context, {
    timing: {
      phases: [
        { name: "turn", length: rise, fixed: true, event: false },
        // A gaze publishes its own `settled`.
        {
          name: "settled",
          length: hold,
          fixed: true,
          event: gaze === undefined,
        },
        { name: "relax", length: fall, fixed: true },
      ],
    },
    groups: [
      [
        ...(yaw === undefined
          ? []
          : [
              {
                type: "trunkTurn" as const,
                props: {
                  start: "start" as const,
                  end: "end" as const,
                  rise,
                  fall,
                  by: { type: "yaw" as const, degrees: yaw },
                },
              },
            ]),
        ...(gaze === undefined
          ? []
          : [
              {
                type: "lookAt" as const,
                props: {
                  start: "start" as const,
                  end: "end" as const,
                  rise,
                  fall,
                  target: gaze,
                  recruit: "head" as const,
                },
              },
            ]),
        ...(tilt === undefined
          ? []
          : [
              {
                type: "lookTilt" as const,
                props: {
                  start: "start" as const,
                  end: "end" as const,
                  rise,
                  fall,
                  roll: tilt,
                },
              },
            ]),
      ],
    ],
  });
}
