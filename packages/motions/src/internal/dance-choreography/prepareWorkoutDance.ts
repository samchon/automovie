import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { motionManner } from "../phase-clock/motionManner";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";
import { WORKOUT_DANCE } from "./WORKOUT_DANCE";
import { WORKOUT_DANCE_STEP } from "./WORKOUT_DANCE_STEP";
import { WORKOUT_DANCE_SWING_SHARE } from "./WORKOUT_DANCE_SWING_SHARE";

/** Prepare the beat clock and footfall pattern for a standing dance. */
export function prepareWorkoutDance(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance>,
): IAutoMovieMotionHumanPrepared {
  const { kind, bpm = 120, count = 8, lock }: AutoMovieMotionHumanWorkout.IDance =
    context.params;
  // The figure starts on the named foot, else the dancer's dominant foot.
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.foot(
    context,
    context.params.side,
  );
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
      lead: WORKOUT_DANCE_SWING_SHARE,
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
        // Forward offsets in figure steps, converted to the pattern's
        // shoulder widths.
        pattern: forwardInSteps(context, WORKOUT_DANCE[kind]),
        windows,
        // The beat fixes the timing; the manner's extent lifts the swing.
        clearance: 0.04 * motionManner(context, context.params.manner).extent,
      }),
    }),
    family: "dance",
    parts: [],
    interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
    decisive: "beat1",
  });
}

/** Scale a pattern's forward offsets from figure steps to shoulder widths. */
function forwardInSteps(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance>,
  pattern: IAutoMovieMotionHumanFoot.IPattern<string>["pattern"],
): IAutoMovieMotionHumanFoot.IPattern<string>["pattern"] {
  const { hipHeight, shoulderHalfWidth } = context.body.measure;
  const scale: number = (WORKOUT_DANCE_STEP * hipHeight) / (2 * shoulderHalfWidth);
  const [first, ...rest] = pattern.map(
    ([lead, lateral, forward]: IAutoMovieMotionHumanFoot.IPatternStep): IAutoMovieMotionHumanFoot.IPatternStep =>
      [lead, lateral, forward * scale],
  );
  return [first!, ...rest];
}
