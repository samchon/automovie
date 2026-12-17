import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartFootwork,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { performLayered } from "../layered-action/performLayered";
import { HUMAN_WORKOUT_RELAX_CUT } from "../workout-planning/HUMAN_WORKOUT_RELAX_CUT";
import { WORKOUT_DANCE } from "./WORKOUT_DANCE";
import { WORKOUT_DANCE_STEP } from "./WORKOUT_DANCE_STEP";
import { WORKOUT_DANCE_SWING_SHARE } from "./WORKOUT_DANCE_SWING_SHARE";
import { actOnFoot } from "./actOnFoot";

type Windows = IAutoMovieMotionHumanPhases.IBeatSequenceTiming["windows"];

/** Step a floor pattern, bounce or sway with a footfall or a dip on each beat. */
export function danceFigure(
  context: IAutoMovieMotionHumanActionContext<
    | AutoMovieMotionHumanWorkout.IDanceSteps
    | AutoMovieMotionHumanWorkout.IDancePlanted
  >,
): ReturnType<typeof performLayered> {
  const { params } = context;
  const { lock }: typeof params = params;
  const { timing, windows }: IAutoMovieMotionHumanPhases.IBeatSequenceTiming =
    AutoMovieMotionHumanPhases.beatSequence({
      source:
        lock === undefined
          ? undefined
          : {
              type: "cues",
              entity: lock.of,
              mode: lock.mode ?? "regularized",
              event: lock.event,
            },
      bpm: params.bpm ?? 120,
      count: params.count ?? 8,
      lead: WORKOUT_DANCE_SWING_SHARE,
      finish: "relax",
    });
  const stepping: boolean =
    params.kind === "stepTouch" || params.kind === "boxStep";
  return performLayered<string>(context, {
    timing: {
      ...timing.props,
      ...("manner" in params ? { manner: params.manner } : {}),
    },
    body: [
      stepping || params.kind === "sway"
        ? actOnFoot(params.side, (side) => figure(side))
        : figure("right"),
    ],
    family: "dance",
    decisive: "beat1",
    interrupts: {
      dance: HUMAN_WORKOUT_RELAX_CUT,
      stand: HUMAN_WORKOUT_RELAX_CUT,
      walk: HUMAN_WORKOUT_RELAX_CUT,
    },
  });

  function figure(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartFootwork<string> {
    switch (params.kind) {
      case "stepTouch":
      case "boxStep":
        return AutoMovieMotionHumanBase.footwork<string>({
          start: "start",
          end: "end",
          steps: footfalls(params.kind, side, windows),
          // The sole clears the other ankle's joint height (provisional).
          lift: { shares: { ankleHeight: 1 } },
        });
      case "bounce":
        return AutoMovieMotionHumanBase.footwork<string>({
          start: "start",
          end: "end",
          steps: [],
          sink: [
            ...windows.flatMap(({ leave, time }) => [
              { time: leave, depth: 0 },
              { time, depth: params.excursion },
            ]),
            { time: "end", depth: 0 },
          ],
        });
      case "sway":
        return AutoMovieMotionHumanBase.footwork<string>({
          start: "start",
          end: "end",
          steps: [],
          weight: [
            ...windows.map(({ time }, index) => ({
              time,
              side:
                index % 2 === 0
                  ? side
                  : AutoMovieMotionHumanDominance.other(side),
              share: { metres: params.excursion },
            })),
            { time: "end", side, share: 0 },
          ],
        });
    }
  }
}

/** The footfalls of a floor pattern, each beside its own entered footprint. */
function footfalls(
  kind: AutoMovieMotionHumanWorkout.IDanceSteps["kind"],
  lead: AutoMovieHumanSide,
  windows: Windows,
): IAutoMovieMotionHumanBase.IFootfall<string>[] {
  const pattern: (typeof WORKOUT_DANCE)[typeof kind] = WORKOUT_DANCE[kind];
  return windows.map((window, index) => {
    const [leads, lateral, forward]: (typeof pattern)[number] =
      pattern[index % pattern.length]!;
    const side: AutoMovieHumanSide = leads
      ? lead
      : AutoMovieMotionHumanDominance.other(lead);
    return {
      ...window,
      side,
      point: "sole",
      kept: true,
      target: {
        type: "proportional",
        of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
        axes: "heading",
        x: {
          shares: {
            shoulderHalfWidth: (lead === "right" ? 2 : -2) * lateral,
          },
        },
        z: { shares: { hipHeight: WORKOUT_DANCE_STEP * forward } },
      },
    };
  });
}
