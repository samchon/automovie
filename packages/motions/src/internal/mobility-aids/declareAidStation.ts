import type {
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AID_STEP_SHARES } from "./AID_STEP_SHARES";
import type { IAidStation } from "./IAidStation";

/**
 * Lay out one station of an aided walk: the aid first, then each foot.
 *
 * A walker advances, then each foot steps, in equal thirds. A cane or crutch
 * swings with the opposite step, which a novice holds back. A braced station
 * follows the author's own seconds.
 */
export function declareAidStation(
  kind: IAutoMovieMotionHumanAidWalk["kind"],
  station: IAutoMovieMotionHumanAidWalk.IStation,
  number: number,
): IAidStation {
  const { brace, duration, pause }: IAutoMovieMotionHumanAidWalk.IStation =
    station;
  const lift: string = `lift${number}`;
  const step: string = `step${number}`;
  const plant: string = `aidPlant${number}`;
  const load: string = `aidLoad${number}`;
  const trail: string = `trail${number}`;
  const rest: string = `aidPause${number}`;
  return {
    lift,
    plant,
    lead: brace !== undefined ? load : kind === "walker" ? plant : step,
    trail,
    rest: pause === undefined || pause === 0 ? undefined : rest,
    phases: [
      ...(brace !== undefined
        ? [
            silent(lift, brace.advance),
            cue(plant, brace.settle),
            cue(load, brace.lead),
            silent(trail, {
              type: "split",
              of: {
                type: "split",
                of: {
                  type: "split",
                  of: duration,
                  lead: brace.advance,
                  take: "rest",
                },
                lead: brace.settle,
                take: "rest",
              },
              lead: brace.lead,
              take: "rest",
            }),
          ]
        : kind === "walker"
          ? [
              silent(lift, third()),
              cue(plant, third()),
              silent(trail, third()),
            ]
          : [
              silent(lift, share("settle")),
              silent(step, share("swing")),
              cue(plant, share("step")),
              silent(trail, share("trail")),
            ]),
      ...(pause === undefined || pause === 0 ? [] : [cue(rest, pause)]),
    ],
  };

  /** A walker's station divides into three equal parts. */
  function third(): IAutoMovieMotionHumanPhases.Length {
    return { type: "part", of: duration, share: 1 / 3 };
  }

  /** A part of the station's own duration at the walker's skill. */
  function share(
    part: keyof typeof AID_STEP_SHARES,
  ): IAutoMovieMotionHumanPhases.Length {
    return {
      type: "part",
      of: duration,
      share: { type: "range", range: AID_STEP_SHARES[part] },
    };
  }

  /** A phase whose opening is an event. */
  function cue(
    name: string,
    length: IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.IPhase {
    return { name, length, fixed: true };
  }

  /** A phase that opens without an event. */
  function silent(
    name: string,
    length: IAutoMovieMotionHumanPhases.Length,
  ): IAutoMovieMotionHumanPhases.IPhase {
    return { name, length, fixed: true, event: false };
  }
}
