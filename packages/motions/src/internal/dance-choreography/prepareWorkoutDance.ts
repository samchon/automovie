import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";
import { WORKOUT_DANCE } from "./WORKOUT_DANCE";

/** Prepare the beat clock and the feet's and hips' figure for a standing dance. */
export function prepareWorkoutDance(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWorkout.IDance>,
): IAutoMovieMotionHumanPrepared {
  const params: AutoMovieMotionHumanWorkout.IDance = context.params;
  const { bpm = 120, count = 8, lock, side = "right" }: AutoMovieMotionHumanWorkout.IDance =
    params;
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
  // The figure's feet over the whole act.
  function base(
    feet: Pick<IAutoMovieMotionHumanBase.IFootwork<string>, "steps" | "sink">,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.footwork(context, {
        phases,
        start: "start",
        end: "end",
        ...feet,
      }),
      family: "dance",
      parts: [],
      interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
      decisive: "beat1",
    });
  }
  // The bounce is the one figure of a single kind, so testing it narrows the
  // figures both ways.
  if (params.kind !== "bounce")
    return base(
      AutoMovieMotionHumanFoot.pattern(context, {
        lead: side,
        pattern: WORKOUT_DANCE[params.kind],
        windows,
        clearance: 0.04,
      }),
    );
  // The bounce drops the hips alone, by the authored excursion.
  const excursion: number = params.excursion;
  if (excursion <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "excursion",
      value: excursion,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m" },
      reason: `a ${params.kind} moves the hips by a positive distance on each beat`,
      fix: "give the metres the hips travel on each beat",
    });
  return base(
    {
      steps: [],
      sink: [
        ...windows.flatMap(
          ({ leave, time }): IAutoMovieMotionHumanBase.ISink<string>[] => [
            { time: leave, depth: 0 },
            { time, depth: excursion },
          ],
        ),
        { time: "end", depth: 0 },
      ],
    },
  );
}
