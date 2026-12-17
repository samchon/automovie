import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanMotionFinding } from "../human-refusal-diagnostics/IHumanMotionFinding";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import type { IHumanQuantitySettled } from "../seeded-variation/IHumanQuantitySettled";
import { HUMAN_INFLUENCE_RAMP } from "./HUMAN_INFLUENCE_RAMP";
import { settleInfluencePeak } from "./settleInfluencePeak";

/**
 * An influence over two instants.
 *
 * Its ramps take 0.1 of the window each and its peak is 1 when absent. It is
 * refused when the window is empty, the ramps do not fit it or the peak leaves
 * [0, 1].
 *
 * A ramp is seconds, or as long as a span of the same phases. The fall takes
 * the window's tail, and the rise fits in the rest, `end - start - fall`. Two
 * spans that meet at an inner instant can pass the window by the rounding of
 * their instants, a few ulps. That rounding is admitted and the ramp pinned to
 * its room, while a material excess is refused.
 */
export function prepareHumanTimedInfluence<Instant extends string>(
  at: (instant: Instant) => number,
  spec: IAutoMovieMotionPhases.IInfluence<Instant>,
  context?: IAutoMovieMotionHumanActionContext,
): IAutoMovieResult<IAutoMovieMotionInfluence, IAutoMovieMotionError, null> {
  const start: number = at(spec.start);
  const end: number = at(spec.end);
  const window: number = end - start;
  const errors: IAutoMovieMotionError[] = [];
  function report(finding: IHumanMotionFinding, time: number): void {
    errors.push(
      toHumanMotionError(
        context === undefined
          ? finding
          : { ...finding, performer: context.subject },
        context === undefined ? undefined : context.offset + time,
      ),
    );
  }
  function seconds(
    ramp: IAutoMovieMotionPhases.IInfluence<Instant>["rise"],
  ): number {
    if (ramp === undefined) return HUMAN_INFLUENCE_RAMP * window;
    return typeof ramp === "number" ? ramp : at(ramp.end) - at(ramp.start);
  }
  if (window <= 0)
    report({
      kind: "parameter",
      axis: "end",
      value: spec.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `"${spec.end}" falls at ${end} s, not after "${spec.start}" at ${start} s`,
      fix: "close the window at an instant after the one that opens it",
    }, end);
  let rise: number = seconds(spec.rise);
  let fall: number = seconds(spec.fall);
  // A ramp given as a span, read apart from `end - start`, rounds a few ulps
  // past its room; admit no more than that rounding and pin the ramp to its
  // room, so the ramps still fill the window exactly.
  const slack: number =
    8 * Number.EPSILON * Math.max(1, window, Math.abs(start), Math.abs(end));
  function check(axis: "fall" | "rise", ramp: number, room: number): number {
    if (ramp > room && ramp - room <= slack) return room;
    if (!(ramp >= 0 && ramp <= room))
      report({
        kind: "parameter",
        axis,
        value: ramp,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: Math.max(0, room),
          unit: "s",
        },
        reason: `the ramps take ${rise} s and ${fall} s of a ${window} s window`,
        fix: "shorten the ramps to fit the window together",
      }, axis === "fall" ? end : start);
    return ramp;
  }
  if (window > 0) {
    fall = check("fall", fall, window);
    rise =
      check("rise", rise, fall >= 0 && fall <= window ? window - fall : window);
  }
  const weighed: ReturnType<typeof settleInfluencePeak> = settleInfluencePeak(
    spec.peak,
    context,
  );
  if (!weighed.success)
    return { success: false, value: null, errors: [...errors, ...weighed.errors] };
  const { value: peak, uses }: IHumanQuantitySettled = weighed.value;
  if (!(peak >= 0 && peak <= 1))
    report({
      kind: "parameter",
      axis: "peak",
      value: peak,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: `a weight of ${peak} leaves [0, 1]`,
      fix: "give a peak weight from 0 to 1",
    }, start);
  return errors.length === 0
    ? {
        success: true,
        value: {
          start,
          end,
          rise,
          fall,
          peak,
          ...(uses.length === 0 ? {} : { uses }),
        },
      }
    : { success: false, value: null, errors };
}
