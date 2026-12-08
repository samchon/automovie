import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanWorkout } from "../../exercise/AutoMovieMotionHumanWorkout";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { HUMAN_WORKOUT_RELAX_CUT as RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";
import { WORKOUT_DANCE } from "./WORKOUT_DANCE";

/** Prepare the beat clock and the feet's and hips' figure for a standing dance. */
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
  // The figure's feet over the whole act, and its parts over them.
  function base(
    feet: Pick<IAutoMovieMotionHumanBase.IFootwork<string>, "steps" | "sink">,
    parts: readonly IAutoMovieMotionHumanPreparedPart[],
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
      parts,
      interrupts: { dance: RELAX_CUT, stand: RELAX_CUT, walk: RELAX_CUT },
      decisive: "beat1",
    });
  }
  if (kind === "stepTouch" || kind === "boxStep")
    return base(
      AutoMovieMotionHumanFoot.pattern(context, {
        lead: side,
        pattern: WORKOUT_DANCE[kind],
        windows,
        clearance: 0.04,
      }),
      [],
    );
  // The planted figures move the hips alone, by the defaults' excursion.
  const hips: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, {
      key: kind === "bounce" ? "dance.bounce" : "dance.sway",
    });
  const reported: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    defaults: [hips.use],
  });
  if (kind === "bounce")
    return base(
      {
        steps: [],
        sink: [
          ...windows.flatMap(
            ({ leave, time }): IAutoMovieMotionHumanBase.ISink<string>[] => [
              { time: leave, depth: 0 },
              { time, depth: hips.value },
            ],
          ),
          { time: "end", depth: 0 },
        ],
      },
      [reported],
    );
  // Each beat's shift runs from its lead-in to the next beat's lead-in, or to
  // the end after the last beat.
  function until(index: number): string {
    return windows[index + 1]?.leave ?? "end";
  }
  return base({ steps: [] }, [
    ...windows.map(
      ({ leave, time }, index: number): IAutoMovieMotionHumanPreparedPart =>
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          start: leave,
          end: until(index),
          rise: phases.time(time) - phases.time(leave),
          fall: phases.time(until(index)) - phases.time(time),
          // Positive azimuths turn to the left: the leading side first.
          toward: {
            type: "heading",
            azimuth: (side === "left") === (index % 2 === 0) ? 90 : -90,
          },
          shift: hips.value,
        }),
    ),
    reported,
  ]);
}
