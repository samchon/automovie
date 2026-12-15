import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import {
  scaleMotionKeyFraction,
  sqrtMotionKeyFraction,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../../exact-polynomials/motionKeyFraction";
import type { IMotionKeyClock } from "../key-clock/IMotionKeyClock";
import { prepareMotionKeyBounds } from "../prepareMotionKeyBounds";
import type { IHermiteRate } from "./IHermiteRate";
import type { ILane } from "./ILane";
import type { ILaneInput } from "./ILaneInput";
import type { ILaneSpan } from "./ILaneSpan";
import type { IMotionKeyCompilation } from "./IMotionKeyCompilation";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";
import type { ISpan } from "./ISpan";
import type { Interpolation } from "./Interpolation";
import type { Refusal } from "./Refusal";
import { domain } from "./domain";
import { dotMotionKeyFractions } from "./dotMotionKeyFractions";
import { feasibleMotionKeyTangent } from "./feasibleMotionKeyTangent";
import { hermitePeak } from "./hermitePeak";
import { hermiteRateCoefficients } from "./hermiteRateCoefficients";
import { isMonotoneHermite } from "./isMonotoneHermite";
import { motionKeyInterpolationField } from "./motionKeyInterpolationField";
import { prepareLane } from "./prepareLane";
import { prepareLaneSpan } from "./prepareLaneSpan";

/**
 * Admit a channel's lanes on a clock and prepare each segment with its
 * exact bounds and, when estimated, its peak speed.
 *
 * Refuses an infinite value or tangent, an authored velocity that leaves a
 * neighboring segment non-monotone, with its feasible range, and bounds that
 * round outside binary64.
 */
export function compile(
  clock: IMotionKeyClock,
  inputs: readonly ILaneInput[],
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean,
): IMotionKeyCompilation | Refusal {
  const n: number = clock.times.length;
  for (let k: number = 0; k < n; ++k)
    for (const input of inputs) {
      const value: number = input.values[k]!;
      // Exact key arithmetic reads only finite values.
      if (Math.abs(value) === Infinity) return domain(paths.value(k), value);
      const key: Interpolation = input.interpolation[k]!;
      if (key.type === "velocity") {
        if (
          (k > 0 || (k + 1 < n && key.after === undefined)) &&
          Math.abs(key.velocity) === Infinity
        )
          return domain(motionKeyInterpolationField(paths, input.axis, k, "velocity"), key.velocity);
        if (k + 1 < n && key.after !== undefined && Math.abs(key.after) === Infinity)
          return domain(motionKeyInterpolationField(paths, input.axis, k, "after"), key.after);
      }
    }
  const lanes: ILane[] = inputs.map((input: ILaneInput): ILane =>
    prepareLane(input, clock.spans),
  );
  const admitted: boolean[][] = lanes.map((lane: ILane): boolean[] =>
    lane.slopes.map((slope: IMotionKeyFraction, i: number): boolean => {
      const outRate: number = lane.outgoing[i]!;
      const inRate: number = lane.incoming[i + 1]!;
      if (outRate === 0 && inRate === 0) return true;
      return isMonotoneHermite(
        slope,
        toMotionKeyFraction(outRate),
        toMotionKeyFraction(inRate),
      );
    }),
  );
  for (let key: number = 0; key < n; ++key)
    for (const side of ["incoming", "outgoing"] as const) {
      const index: number = side === "incoming" ? key - 1 : key;
      if (index < 0 || index >= n - 1) continue;
      for (const [axis, lane] of lanes.entries()) {
        if (admitted[axis]![index]) continue;
        const interpolation: Interpolation = lane.interpolation[key]!;
        if (interpolation.type !== "velocity") continue;
        const authored: "velocity" | "after" =
          side === "outgoing" && interpolation.after !== undefined
            ? "after"
            : "velocity";
        const feasible: Curve.IRange | null = feasibleMotionKeyTangent(
          lane,
          key,
          authored,
        );
        const value: number =
          authored === "after" ? interpolation.after! : interpolation.velocity;
        const time: number = clock.times[key]!;
        const opposing: string = paths.interpolation(
          side === "incoming" ? key - 1 : key + 1,
        );
        return {
          success: false,
          type: "velocity",
          axis: motionKeyInterpolationField(paths, lane.axis, key, authored),
          value,
          feasible:
            feasible === null
              ? null
              : {
                  type: "range",
                  minimum: feasible.low,
                  maximum: feasible.high,
                  unit: "channel units/s",
                },
          fix:
            feasible === null
              ? `Change ${opposing} or add a turning key for segment ${index}'s ${side} tangent at ${time} s.`
              : `Use a rate in the feasible range for segment ${index}'s ${side} tangent at ${time} s.`,
        };
      }
    }

  const spans: ISpan[] = [];
  for (const [i, duration] of clock.spans.entries()) {
    const next: number = i + 1;
    const stop: boolean =
      inputs[0]!.interpolation[i]!.type === "stop" &&
      inputs[0]!.interpolation[next]!.type === "stop";
    if (admitted.some((lane: boolean[]): boolean => !lane[i]))
      return domain(paths.value(i), inputs[0]!.values[i]!);
    const compiled: ILaneSpan[] = lanes.map((lane: ILane): ILaneSpan =>
      prepareLaneSpan(lane, i, duration, stop),
    );
    const bounds = prepareMotionKeyBounds(
      compiled.map(
        (lane: ILaneSpan): readonly IMotionKeyFraction[] => lane.position,
      ),
      compiled.map(
        (lane: ILaneSpan): readonly IMotionKeyFraction[] => lane.rates,
      ),
    );
    if (bounds === undefined)
      return domain(paths.value(next), inputs[0]!.values[next]!);
    let peak: number | undefined;
    if (estimatePeak && stop) {
      // The stop quintic's rate peaks at its midpoint, 3/8 of its middle control.
      const midpoint: IMotionKeyFraction[] = compiled.map(
        (lane: ILaneSpan): IMotionKeyFraction =>
          scaleMotionKeyFraction(lane.rates[2]!, 3n, 8n),
      );
      peak = sqrtMotionKeyFraction(dotMotionKeyFractions(midpoint, midpoint), 0);
    } else if (estimatePeak)
      peak = hermitePeak(
        compiled.map((lane: ILaneSpan, axis: number): IHermiteRate =>
          hermiteRateCoefficients(
            lanes[axis]!.slopes[i]!,
            lane.rates[0]!,
            lane.rates[2]!,
          ),
        ),
      );
    spans.push({ stop, lanes: compiled, ...bounds, peak });
  }
  return { success: true, lanes, spans };
}
