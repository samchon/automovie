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
  const knots: readonly number[] = [
    ...new Set([start, first, ...rate.times.filter((second) => second > first && second < last), last, end]),
  ];

  const times: number[] = [start];
  const coefficients: number[] = [];
  const findings: StagedFinding[] = [];
  const producer: string = "AutoMovieKinematicsPathTiming.integrate";
  if (ramp > ease)
    findings.push(stagedFinding(producer, {
      kind: "missed", severity: "warning", segments: ["pace", "ramp"], value: ramp,
      expected: `At most ${ease} s for each ramp`,
      reason: `Two ramps of ${ramp} s do not fit from ${start} to ${end} s. Each lasts ${ease} s.`,
      fix: "Shorten the ramps or lengthen the run.",
    }));
  let worst: number = 0;
  const cubic: Float64Array = new Float64Array(4);
  const piece: Float64Array = new Float64Array(4);
  const sampleValues: Float64Array = new Float64Array(1);
  const sampleChanges: Float64Array = new Float64Array(1);
  let value: number = begin;
  for (const [index, to] of knots.slice(1).entries()) {
    const from: number = knots[index]!;
    const seconds: number = to - from;
    const before: ISpeed = to <= first
      ? { speed, change: 0 }
      : speedAt(from, "right");
    const after: ISpeed = from >= last ? REST : speedAt(to, "left");
    writeCubicPiece(
      cubic,
      0,
      seconds,
      before.speed,
      before.change,
      after.speed,
      after.change,
    );
    const [c0, c1, c2, c3] = cubic as unknown as readonly [number, number, number, number];
    const gone = (u: number): number => u *
      (c0 +
      u * (c1 / 2 +
      u * (c2 / 3 +
      (u *
      c3) / 4)));
    const speedIn = (u: number): number => c0 + u * (c1 + u * (c2 + u * c3));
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
    for (let part: number = 1; part <= parts; ++part) {
      const [low, high]: readonly [number, number] = [
        (seconds * (part - 1)) / parts,
        (seconds * part) / parts,
      ];
      writeCubicPiece(
        piece,
        0,
        high - low,
        value + gone(low),
        speedIn(low),
        value + gone(high),
        speedIn(high),
      );
      coefficients.push(piece[0]!, piece[1]!, piece[2]!, piece[3]!);
      times.push(part === parts ? to : from + high);
    }
    value += gone(seconds);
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
    times: Float64Array.from(times),
    coefficients: Float64Array.from(coefficients),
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
