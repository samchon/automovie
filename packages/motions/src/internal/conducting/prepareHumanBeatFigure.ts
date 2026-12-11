import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesBeats,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type {
  AutoMovieMotionHumanInstrumentStroke,
} from "../../authoring/AutoMovieMotionHumanInstrumentStroke";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { requireHumanObjectCheck } from "../object-affordances/requireHumanObjectCheck";
import { AutoMovieMotionHumanObject } from "../../perform";
import { HUMAN_BEAT_FIGURE_HALF } from "./HUMAN_BEAT_FIGURE_HALF";
import { HUMAN_BEAT_FIGURE_REBOUND } from "./HUMAN_BEAT_FIGURE_REBOUND";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/**
 * Bind the baton, meter and cues to the root-local beat figure.
 *
 * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/tempo.py#L791-L810 for quarter-note timing.
 */
export function prepareHumanBeatFigure(
  context: IAutoMovieMotionHumanActionContext,
  { baton, ictuses, hand, bars = 2, bpm = 120, lock }: AutoMovieMotionHumanInstrumentStroke.IBeatFigure,
): IAutoMovieResult<AutoMovieMotionHumanInstrumentStroke.IBeatFigurePlan, IAutoMovieMotionError, AutoMovieMotionHumanInstrumentStroke.IBeatFigurePlan | null> {
  let side: AutoMovieHumanSide;
  try {
    side = AutoMovieMotionHumanEntry.held(context, {
      prop: baton,
      axis: "baton",
      ...(hand === undefined ? {} : { side: hand }),
    });
  } catch (error) {
    if (!isHumanMotionAbort(error) || error.structural) throw error;
    return { success: false, value: null, errors: [error] };
  }
  const holders = admitHumanNumericRange("baton holders", AutoMovieMotionHumanEntry.holding(context, baton).length, {
    kind: "range", minimum: 1, maximum: 1, unit: "hands",
  });
  if (!holders.success) return holders;
  requireHumanObjectCheck(
    AutoMovieMotionHumanObject.check(context, { prop: baton, sites: ["tip"] }),
    "baton",
  );
  const meter: number = ictuses.length;
  const barCount = admitHumanNumericRange("bars", bars, {
    kind: "range", minimum: 1, maximum: null, unit: "", whole: true,
  });
  if (!barCount.success) return barCount;
  const clock = AutoMovieMotionHumanPhases.beats(context, {
      source:
        lock === undefined
          ? { type: "tempo", bpm, offset: 60 / bpm }
          : {
              type: "cues",
              entity: lock.of,
              mode: lock.mode ?? "regularized",
              ...(lock.event === undefined ? {} : { event: lock.event }),
            },
      count: barCount.value * meter,
      meter,
    });
  if (clock.value === null) return noHumanMotionValue(clock);
  const { beats, spans }: IAutoMovieMotionHumanPhasesBeats = clock.value;
  const opening = admitHumanNumericRange("first beat", beats[0]!, {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  });
  if (!opening.success) return clock.success
    ? opening
    : { ...clock, value: null, errors: [...clock.errors, ...opening.errors] };
  const first = opening.value;
  const period: number = spans.at(-1) ?? first;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: first, event: false, fixed: true },
        ...beats.map(
          (_: number, i: number): IAutoMovieMotionHumanPhases.IPhase => ({
            name: `beat.${i + 1}`,
            length: spans[i] ?? period,
            fixed: true,
          }),
        ),
      ],
      names: {
        "beat.1": "strokeStart",
        [`beat.${beats.length}`]: "strokeEnd",
      },
    });
  const frame: IAutoMovieMotionFrameTargetRoot = { type: "root" };
  const tip: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    { target: { type: "site", entity: baton, site: "tip" }, in: frame },
  )(0).position;
  const { shoulderHalfWidth, shoulderHeight, forearm, upperArm } =
    context.body.measure;
  const inward: number = side === "right" ? 1 : -1;
  const center: IAutoMovieVector3 = {
    x: (-inward * shoulderHalfWidth) / 2,
    y: shoulderHeight - 0.1,
    z: forearm + 0.6 * upperArm,
  };
  const positions: readonly IAutoMovieVector3[] = ictuses.map(
    (key: AutoMovieMotionHumanInstrumentStroke.IIctus): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(center, {
        x: inward * key.inward * HUMAN_BEAT_FIGURE_HALF,
        y: key.up * HUMAN_BEAT_FIGURE_HALF,
        z: 0,
      }),
  );
  const points: IAutoMovieVector3[] = [
    tip,
    AutoMovieEngineVector3.add(center, {
      x: 0,
      y: HUMAN_BEAT_FIGURE_HALF,
      z: 0,
    }),
  ];
  const ratios: number[] = [0, first / 4 / phases.end];
  for (const [i, time] of beats.entries()) {
    const position: IAutoMovieVector3 = positions[i % meter]!;
    points.push(position);
    ratios.push(time / phases.end);
    const next: number | undefined = beats[i + 1];
    if (next === undefined) continue;
    points.push(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.prepareLerp(
          position,
          positions[(i + 1) % meter]!,
        )(0.5),
        HUMAN_BEAT_FIGURE_REBOUND,
      ),
    );
    ratios.push(AutoMovieEngineMath.midpoint(time, next) / phases.end);
  }
  points.push(tip);
  ratios.push(1);
  return { ...clock, value: { phases, side, path: { type: "polyline", points }, ratios } };
}
