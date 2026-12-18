import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeat,
  IAutoMovieMotionHumanTimedOperation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BEAT_FIGURE_HALF } from "./HUMAN_BEAT_FIGURE_HALF";
import { HUMAN_BEAT_FIGURE_RISE } from "./HUMAN_BEAT_FIGURE_RISE";

/**
 * Trace a baton's tip through its ictuses on their beats, rebounding between
 * them.
 *
 * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/tempo.py#L791-L810 for quarter-note timing.
 */
export function declareHumanBeatFigure({
  baton,
  ictuses,
  bars = 2,
  bpm = 120,
  lock,
}: IAutoMovieMotionHumanInstrumentStroke.IBeatFigure): IAutoMovieMotionHumanTimedOperation<
  string,
  IAutoMovieMotionHumanPartSided
> {
  const beats: readonly IAutoMovieMotionHumanInstrumentStroke.IIctus[] =
    Array.from({ length: bars }, (): typeof ictuses => ictuses).flat();
  const names: readonly string[] = beats.map(
    (_, index: number): string => `beat.${index + 1}`,
  );
  const last: string = `beat.${beats.length}`;
  const beat: Omit<IAutoMovieMotionHumanPhasesBeat, "index"> = {
    type: "beat",
    source:
      lock === undefined
        ? { type: "tempo", bpm, offset: "interval" }
        : {
            type: "cues",
            entity: lock.of,
            mode: lock.mode ?? "regularized",
            ...(lock.event === undefined ? {} : { event: lock.event }),
          },
    count: beats.length,
    closing: bpm,
  };
  return {
    clock: {
      phases: [
        {
          name: "prepare",
          length: { ...beat, index: 0, lead: 0.75 },
          event: false,
        },
        { name: "raised", length: { ...beat, index: 0 }, event: false },
        ...names.map(
          (name: string, index: number): IAutoMovieMotionHumanPhases.IPhase => ({
            name,
            length: { ...beat, index: index + 1 },
          }),
        ),
      ],
    },
    operation: {
      type: "sided",
      by: { type: "holder", prop: baton },
      left: trace("left"),
      right: trace("right"),
    },
  };

  function trace(side: AutoMovieHumanSide): IAutoMovieMotionHumanPartReachArm {
    return {
      type: "reachArm",
      props: {
        side,
        stages: [
          {
            type: "trace",
            effector: { type: "held", prop: baton, site: "tip" },
            frame: {
              type: "proportional",
              of: { type: "root" },
              x: {
                shares: { shoulderHalfWidth: side === "right" ? -0.5 : 0.5 },
              },
              y: { shares: { shoulderHeight: 1 }, metres: -0.1 },
              z: { shares: { forearm: 1, upperArm: 0.6 } },
            },
            path: {
              type: "rebound",
              size: HUMAN_BEAT_FIGURE_HALF,
              rise: HUMAN_BEAT_FIGURE_RISE,
              from: { x: 0, y: 1, z: 0 },
              points: beats.map(
                ({
                  inward,
                  up,
                }: IAutoMovieMotionHumanInstrumentStroke.IIctus): IAutoMovieVector3 => ({
                  x: side === "right" ? inward : -inward,
                  y: up,
                  z: 0,
                }),
              ),
            },
            times: ["raised", ...names],
            start: "raised",
            end: last,
          },
        ],
        back: "end",
      },
    };
  }
}
