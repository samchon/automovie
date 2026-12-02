import type { IAutoMovieMotionHumanStep } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanShuffle } from "./IHumanShuffle";
import { admitHumanWindow } from "./admitHumanWindow";

/*
 * Refuse steps whose windows are reversed, overlap where a step must land first,
 * or outlast the phases. Instants are sums of the phases' lengths, so each is
 * compared within the rounding those sums can carry.
 */
export function admitHumanShuffleClock<Instant extends string>(
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  shuffle: Pick<
    IHumanShuffle,
    "count" | "lift" | "land" | "trail" | "span" | "duration"
  >,
): void {
  const rounding: number =
    2 * (shuffle.count + 1) * Number.EPSILON * shuffle.duration;
  admitHumanWindow("to", props.end, shuffle.lift, shuffle.land);
  if (props.follow !== undefined && shuffle.trail !== undefined) {
    admitHumanWindow(
      "follow.to",
      props.follow.end,
      shuffle.trail.start,
      shuffle.trail.end,
    );
    const step: boolean = props.follow.type === "step";
    const earliest: number = step ? shuffle.land : shuffle.lift;
    if (shuffle.trail.start < earliest - rounding)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow.from",
        value: props.follow.start,
        feasible: { kind: "range", minimum: earliest, maximum: null, unit: "s" },
        reason: step
          ? `the trailing foot would lift at ${shuffle.trail.start} s, before the first lands at ${shuffle.land} s`
          : `the trailing foot would slide at ${shuffle.trail.start} s, before the first lifts at ${shuffle.lift} s`,
        fix: step
          ? "lift the trailing foot once the first has landed, or drag it"
          : "start the drag once the first foot has lifted",
      });
  }
  if (shuffle.lift + shuffle.count * shuffle.span > shuffle.duration + rounding)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "count",
      value: shuffle.count,
      feasible: {
        kind: "range",
        minimum: 1,
        maximum: Math.max(
          1,
          Math.floor(
            (shuffle.duration + rounding - shuffle.lift) / shuffle.span,
          ),
        ),
        unit: "",
        whole: true,
      },
      reason: `${shuffle.count} steps of ${shuffle.span} s from ${shuffle.lift} s outlast the ${shuffle.duration} s phases`,
      fix: "take fewer steps, or lengthen the phases",
    });
}
