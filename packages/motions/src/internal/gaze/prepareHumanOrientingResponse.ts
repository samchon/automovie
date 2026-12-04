import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import type { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { prepareMeasureHumanGaze as prepareMeasure } from "./prepareMeasureHumanGaze";

/** Bind reaction, turn and seeded dwell to the orienting clock. */
export function prepareHumanOrientingResponse(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanLook.IOrienting,
): AutoMovieMotionHumanLook.IOriented {
  const { cue, duration, field, hold, recruit, target }: AutoMovieMotionHumanLook.IOrienting = props;
  const shift: IAutoMovieMotionHumanLook.IMeasured = prepareMeasure(context, {
    target,
    ...(recruit === undefined ? {} : { recruit }),
    ...(cue === undefined ? {} : { cue }),
  })(0);
  if (cue === undefined && field !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within(
      "yaw",
      shift.yaw,
      -field,
      field,
      "degrees",
    );
  const reacted: IAutoMovieMotionHumanVariation.IReacted | undefined =
    cue === undefined
      ? undefined
      : AutoMovieMotionHumanVariation.reaction(context, {
          sense: cue === "signal" ? "heard" : "seen",
          stimulus: "look.cue",
        });
  const held: IAutoMovieMotionHumanVariation.IQuantified | undefined =
    duration === undefined
      ? AutoMovieMotionHumanVariation.quantity(context, { range: hold })
      : undefined;
  const delay: number = reacted?.delay ?? 0;
  const settle: number = Math.max(shift.eyes, shift.head, shift.trunk);
  const reaction: IAutoMovieMotionHumanPhases.IFittedDuration | undefined =
    duration === undefined
      ? undefined
      : AutoMovieMotionHumanPhases.fit(
          AutoMovieMotionHumanRefusal.Bound.above(
            "duration",
            duration,
            0,
            "s",
          ),
          delay,
        );
  const turn: IAutoMovieMotionHumanPhases.IFittedDuration | undefined =
    reaction === undefined
      ? undefined
      : AutoMovieMotionHumanPhases.fit(reaction.remaining, settle);
  return {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "react",
          length: reaction?.opening ?? delay,
          still: true,
          event: false,
        },
        {
          name: "turn",
          length: turn?.opening ?? settle,
          fixed: true,
          event: false,
        },
        {
          name: "track",
          length: turn?.remaining ?? held!.value,
          still: true,
          event: false,
        },
      ],
    }),
    timing: prepareHumanPart({
      variations: [
        ...(reacted?.uses ?? []),
        ...(held === undefined ? [] : [held.use]),
      ],
    }),
  };
}
