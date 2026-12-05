import type { IAutoMovieMotionHumanHandrimStroke } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IHumanHandrimStrokePhasesPhases } from "./IHumanHandrimStrokePhasesPhases";

/**
 * A handrim stroke's phases: the hand approaches the rim, pushes it to the
 * release and recovers, each a positive span; `catch` cues the rim's grasp and
 * `release` the end of the push.
 * Parameter params: The approach, push and recovery seconds.
 * Returns: The release, the stroke's own length in seconds and its cues.
 * When a phase is not positive, or the phases do not
 * give distinct finite instants.
 */
export function humanHandrimStrokePhases(
  params: Pick<
    IAutoMovieMotionHumanHandrimStroke,
    "approach" | "push" | "recovery"
  >,
): IHumanHandrimStrokePhasesPhases {
  const { approach, push, recovery } = params;
  const release: number = approach + push;
  const end: number = release + recovery;
  positive("approach", approach);
  positive("push", push);
  positive("recovery", recovery);
  if (approach >= release || release >= end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: end,
      feasible: null,
      reason: "the phase durations do not produce distinct times",
      fix: "give positive phase seconds of comparable scale",
    });
  return {
    release,
    end,
    events: [
      { name: "catch", time: approach },
      { name: "release", time: release },
    ],
  };
}

/**
 * Refuse a phase of no positive seconds.
 */
function positive(axis: string, value: number): void {
  if (value <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "the phase needs positive seconds",
      fix: "give a positive duration in seconds for this phase",
    });
}

export type { IHumanHandrimStrokePhasesPhases } from "./IHumanHandrimStrokePhasesPhases";
