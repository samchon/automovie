import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { WORKOUT_DANCE } from "./WORKOUT_DANCE";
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
        pattern: WORKOUT_DANCE[kind],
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
