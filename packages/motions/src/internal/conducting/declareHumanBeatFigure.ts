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
import { HUMAN_BEAT_FIGURE_REBOUND } from "./HUMAN_BEAT_FIGURE_REBOUND";

/**
 * Trace a baton's tip through its ictuses on their beats, rebounding halfway.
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
  const interval: number = 60 / bpm;
  const beat: Omit<IAutoMovieMotionHumanPhasesBeat, "index"> = {
    type: "beat",
    source:
      lock === undefined
        ? { type: "tempo", bpm, offset: interval }
        : {
            type: "cues",
            entity: lock.of,
            mode: lock.mode ?? "regularized",
            ...(lock.event === undefined ? {} : { event: lock.event }),
          },
    count: bars * ictuses.length,
  };
  const beats: readonly IAutoMovieMotionHumanInstrumentStroke.IIctus[] =
    Array.from({ length: bars }, (): typeof ictuses => ictuses).flat();
  return {
    clock: {
      phases: [
        { name: "prepare", length: { ...beat, index: 0, lead: 0.75 }, event: false },
        { name: "raised", length: { ...beat, index: 0 }, event: false },
        ...beats.flatMap(
          (_, index: number): IAutoMovieMotionHumanPhases.IPhase[] =>
            index === beats.length - 1
              ? [
                  {
                    name: `beat.${index + 1}`,
                    length: { ...beat, index: index + 1, closing: interval },
                  },
                ]
              : [
                  {
                    name: `beat.${index + 1}`,
                    length: { ...beat, index: index + 1, lead: 0.5 },
                  },
                  {
                    name: `rebound.${index + 1}`,
                    length: { ...beat, index: index + 1 },
                    event: false,
                  },
                ],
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
    const inward: number = side === "right" ? 1 : -1;
    const points: readonly IAutoMovieVector3[] = beats.map(
      (ictus: IAutoMovieMotionHumanInstrumentStroke.IIctus): IAutoMovieVector3 => ({
        x: inward * ictus.inward * HUMAN_BEAT_FIGURE_HALF,
        y: ictus.up * HUMAN_BEAT_FIGURE_HALF,
        z: 0,
      }),
    );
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
              x: { shares: { shoulderHalfWidth: -inward / 2 } },
              y: { shares: { shoulderHeight: 1 }, metres: -0.1 },
              z: { shares: { forearm: 1, upperArm: 0.6 } },
            },
            path: {
              type: "polyline",
              points: [
                { x: 0, y: HUMAN_BEAT_FIGURE_HALF, z: 0 },
                ...points.flatMap(
                  (point: IAutoMovieVector3, index: number): IAutoMovieVector3[] => {
                    const next: IAutoMovieVector3 | undefined = points[index + 1];
                    return next === undefined
                      ? [point]
                      : [
                          point,
                          {
                            x: (point.x + next.x) / 2,
                            y: (point.y + next.y) / 2 + HUMAN_BEAT_FIGURE_REBOUND,
                            z: 0,
                          },
                        ];
                  },
                ),
              ],
            },
            times: [
              "raised",
              ...beats.flatMap((_, index: number): string[] =>
                index === beats.length - 1
                  ? [`beat.${index + 1}`]
                  : [`beat.${index + 1}`, `rebound.${index + 1}`],
              ),
            ],
            start: "raised",
            end: `beat.${beats.length}`,
          },
        ],
        back: "end",
      },
    };
  }
}
