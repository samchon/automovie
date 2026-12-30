import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";

/** A speed and its change at one second. */
interface ISpeed {
  readonly speed: number;
  readonly change: number;
}

const REST: ISpeed = { speed: 0, change: 0 };

/**
 * Write the number that changes at a stated speed as cubics.
 *
 * The speed is a cubic in each piece, so the number is a polynomial `c₃u⁴/4 + …` of degree 4.
 * A cubic with its values and speeds at both ends of `h` seconds differs from it by
 * `c₃/4 · u²(h − u)²`, at most `|c₃| h⁴ / 64`. That tells the number of parts beforehand, and
 * since every knot has the exact value the errors do not add up.
 *
 * @reference [R. L. Burden and J. D. Faires, Numerical Analysis (Brooks/Cole, 9th ed., 2011), Ch. 3.4, Theorem 3.9]: cubic Hermite interpolation remainder `f^(4)(ξ) h⁴ / 384`, which for quartic `c₃u⁴/4` (`f^(4) = 6c₃`) yields the exact bound `|c₃| h⁴ / 64`.
 */
export function integrateRate({
  rate,
  interval: { start, end },
  ramp,
  value: begin,
  speed,
  tolerance,
}: AutoMovieKinematicsPathTiming.IRated): AutoMovieKinematicsPathTiming.IIntegrated {
  const { writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const ease: number = Math.min(ramp, (end - start) / 2);
  const first: number = start + ease;
  const last: number = Math.max(first, end - ease);
  const knots: number[] = [start];
  if (first > start) knots.push(first);
  const rateTimes = rate.times;
  for (let i: number = 0; i < rateTimes.length; ++i) {
    const second: number = rateTimes[i]!;
    if (second <= first) continue;
    if (second >= last) break;
    if (second > knots[knots.length - 1]!) knots.push(second);
  }
  if (last > knots[knots.length - 1]!) knots.push(last);
  if (end > knots[knots.length - 1]!) knots.push(end);

  const findings: StagedFinding[] = [];
  const producer: string = "AutoMovieKinematicsPathTiming.integrate";
  if (ramp > ease)
    findings.push(stagedFinding(producer, {
      kind: "missed", severity: "warning", segments: ["pace", "ramp"], value: ramp,
      expected: `At most ${ease} s for each ramp`,
      reason: `Two ramps of ${ramp} s do not fit from ${start} to ${end} s. Each lasts ${ease} s.`,
      fix: "Shorten the ramps or lengthen the run.",
    }));
  const segmentCount: number = knots.length - 1;
  const segmentCubics: Float64Array = new Float64Array(4 * segmentCount);
  const segmentParts: Int32Array = new Int32Array(segmentCount);
  const sampleValues: Float64Array = new Float64Array(1);
  const sampleChanges: Float64Array = new Float64Array(1);
  let worst: number = 0;
  let totalParts: number = 0;
  for (let index: number = 0; index < segmentCount; ++index) {
    const from: number = knots[index]!;
    const to: number = knots[index + 1]!;
    const seconds: number = to - from;
    const before: ISpeed = to <= first
      ? { speed, change: 0 }
      : speedAt(from, "right");
    const after: ISpeed = from >= last ? REST : speedAt(to, "left");
    const offset: number = 4 * index;
    writeCubicPiece(
      segmentCubics,
      offset,
      seconds,
      before.speed,
      before.change,
      after.speed,
      after.change,
    );
    const c3: number = segmentCubics[offset + 3]!;
    const missed: number = (Math.abs(c3) *
      seconds *
      seconds *
      seconds *
      seconds) /
      64;
    // An integral through degree three is exact, even without an allowance.
    // Subdivision cannot certify an error below the precision of the remainder
    // itself, or write distinct knots closer than the clock's resolution.
    let parts: number = 1;
    if (missed > tolerance) {
      const resolution: number = Math.max(Math.abs(from), Math.abs(to)) *
        Number.EPSILON;
      if (tolerance > 0 && tolerance >= missed * Number.EPSILON) {
        const needed: number = Math.ceil(
          Math.sqrt(Math.sqrt(missed / tolerance)),
        );
        const step: number = seconds / needed;
        // EPSILON times a clock reading is an upper bound on its spacing.
        // A smaller step that is exact at both extremes also fits throughout.
        if (
          step >= resolution ||
          (from + step - from === step &&
          to - (to -
          step) === step)
        )
          parts = needed;
      }
      if (parts === 1) worst = Math.max(worst, missed);
    }
    segmentParts[index] = parts;
    totalParts += parts;
  }

  const times: Float64Array = new Float64Array(totalParts + 1);
  const coefficients: Float64Array = new Float64Array(4 * totalParts);
  times[0] = start;
  let value: number = begin;
  let outPiece: number = 0;
  for (let index: number = 0; index < segmentCount; ++index) {
    const from: number = knots[index]!;
    const to: number = knots[index + 1]!;
    const seconds: number = to - from;
    const offset: number = 4 * index;
    const c0: number = segmentCubics[offset]!;
    const c1: number = segmentCubics[offset + 1]!;
    const c2: number = segmentCubics[offset + 2]!;
    const c3: number = segmentCubics[offset + 3]!;
    const parts: number = segmentParts[index]!;
    for (let part: number = 1; part <= parts; ++part) {
      const low: number = (seconds * (part - 1)) / parts;
      const high: number = (seconds * part) / parts;
      const lowGone: number = low * (c0 + low * (c1 / 2 + low * (c2 / 3 + (low * c3) / 4)));
      const highGone: number = high * (c0 + high * (c1 / 2 + high * (c2 / 3 + (high * c3) / 4)));
      const lowSpeed: number = c0 + low * (c1 + low * (c2 + low * c3));
      const highSpeed: number = c0 + high * (c1 + high * (c2 + high * c3));
      writeCubicPiece(
        coefficients,
        4 * outPiece,
        high - low,
        value + lowGone,
        lowSpeed,
        value + highGone,
        highSpeed,
      );
      ++outPiece;
      times[outPiece] = part === parts ? to : from + high;
    }
    value += seconds * (c0 + seconds * (c1 / 2 + seconds * (c2 / 3 + (seconds * c3) / 4)));
  }
  if (worst > 0)
    findings.push(stagedFinding(producer, {
      kind: tolerance === 0 ? "missing" : "missed",
      severity: "warning",
      segments: ["course", "rate"],
      value: tolerance,
      expected: "A positive coordinate tolerance representable over the run",
      reason: `The integral from ${start} to ${end} s needs a quartic. With allowance ${tolerance}, the cubic keeps the endpoint values and rates and misses by up to ${worst}.`,
      fix: "State a representable coordinate tolerance or use a rate of degree at most two without ramps.",
    }));
  return {
    findings,
    kind: "scalar",
    width: 1,
    times,
    coefficients,
  };

  function speedAt(second: number, side: AutoMovieCompilerSide): ISpeed {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      rate,
      second,
      side,
      sampleValues,
      sampleChanges,
    );
    return { speed: sampleValues[0]!, change: sampleChanges[0]! };
  }
}
