import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";

/** Prepare the beat clock and footfall pattern for a standing dance. */
export function prepareWorkoutDance(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance>,
): IAutoMovieMotionHumanPrepared {
  const { kind, bpm = 120, count = 8, lock, side = "right" }: AutoMovieMotionHumanWorkout.IDance =
    context.params;
  const { phases, windows }: IAutoMovieMotionHumanPhases.IBeatSequence =
    AutoMovieMotionHumanPhases.beatSequence(context, {
      ...(lock === undefined
        ? {}
        : {
            source: {
              type: "cues",
              entity: lock.of,
              mode: lock.mode ?? "regularized",
              ...(lock.event === undefined ? {} : { event: lock.event }),
            },
          }),
      bpm,
      count,
      lead: 0.5,
      finish: "relax",
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.footwork(context, {
      phases,
      start: "start",
      end: "end",
      ...AutoMovieMotionHumanFoot.pattern(context, {
        lead: side,
        pattern: DANCE[kind],
        windows,
        clearance: 0.04,
      }),
    }),
    family: "dance",
    parts: [],
    interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
    decisive: "beat1",
  });
}

/** Forward and lateral footfall offsets for the step-touch and box figures. */
const DANCE: Readonly<Record<
  AutoMovieMotionHumanWorkout.IDance["kind"],
  IAutoMovieMotionHumanFoot.IPattern<string>["pattern"]
>> = {
  stepTouch: [
    [true, -1, 0],
    [false, -1, 0],
    [false, 0, 0],
    [true, 0, 0],
  ],
  boxStep: [
    [true, 0, 1],
    [false, 1, 1],
    [true, 1, 1],
    [false, 1, 0],
    [true, 0, 0],
    [false, 0, 0],
  ],
};
