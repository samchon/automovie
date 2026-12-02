import type {
  IAutoMovieMotionCatenary,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { refuseKernel } from "./internal/refuseKernel";

/** Shapes an inextensible line under world −Y gravity. */
export namespace AutoMovieEngineMotionCatenary {
  /** A hung line in world metres, independent of time. */
  export interface ICurve {
    /** The line's arc length, metres. */
    length: number;

    /** True when the line's length equals the distance between its ends. */
    taut: boolean;

    /** Vertex radius in metres. Infinity for taut and zero for doubled lines. */
    parameter: number;

    /** The lowest point between the two ends, including the ends. */
    lowest: IAutoMovieVector3;

    /** World point at arc distance in metres from the first end. Clamps at the ends. */
    point: (distance: number) => IAutoMovieVector3;

    /** Unit tangent toward the second end. At a doubled fold it points up. */
    tangent: (distance: number) => IAutoMovieVector3;
  }

  /** The input or numerical limit preventing an exact line. */
  export type RefusalKind = "length" | "span" | "precision";

  /**
   * Prepare a line between fixed endpoints.
   *
   * Give a positive finite length at least as long as the chord. Equality
   * gives a taut segment. Vertically aligned slack ends give a doubled line.
   * A nonrepresentable catenary returns a precision refusal.
   */
  export function prepare(
    props: IAutoMovieMotionCatenary.IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<ICurve>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.from);
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.copy(props.to);
    const length: number = props.length;
    if (!(length > 0 && Number.isFinite(length)))
      return refuseKernel(
        "length",
        "length",
        length,
        "Give a positive finite length in metres.",
      );
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const { y: vertical }: IAutoMovieVector3 = delta;
    const horizontal: number = Math.hypot(delta.x, delta.z);
    const chord: number = Math.hypot(horizontal, vertical);
    if (!Number.isFinite(chord))
      return refuseKernel(
        "span",
        "span",
        chord,
        "Give finite endpoints at a finite distance.",
      );
    if (length < chord)
      return refuseKernel(
        "span",
        "length",
        length,
        "Use at least the distance between the endpoints.",
        { minimum: chord, unit: "m" },
      );

    const curve: ICurve | null =
      length === chord
        ? prepareTaut(from, to, delta, length)
        : horizontal === 0
          ? prepareDoubled(from, to, vertical, length)
          : prepareSlack(from, to, delta, horizontal, chord, length);
    if (curve === null || !Number.isFinite(curve.lowest.y))
      return refuseKernel(
        "precision",
        "length",
        length,
        "Use a representable span and slack length.",
      );
    return { success: true, value: curve };
  }
}

type ICurve = AutoMovieEngineMotionCatenary.ICurve;

function prepareTaut(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  length: number,
): ICurve {
  const direction: IAutoMovieVector3 = {
    x: delta.x / length,
    y: delta.y / length,
    z: delta.z / length,
  };
  return {
    length,
    taut: true,
    parameter: Infinity,
    lowest: { ...(from.y <= to.y ? from : to) },
    point: (distance: number): IAutoMovieVector3 =>
      distance <= 0
        ? { ...from }
        : distance >= length
          ? { ...to }
          : AutoMovieEngineVector3.add(
              from,
              AutoMovieEngineVector3.scale(direction, distance),
            ),
    tangent: (): IAutoMovieVector3 => ({ ...direction }),
  };
}

function prepareDoubled(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  vertical: number,
  length: number,
): ICurve {
  const descent: number =
    vertical < 0 ? length + (-length - vertical) / 2 : (length - vertical) / 2;
  const lowest: IAutoMovieVector3 = {
    x: from.x,
    y: from.y - descent,
    z: from.z,
  };
  return {
    length,
    taut: false,
    parameter: 0,
    lowest: { ...lowest },
    point: (distance: number): IAutoMovieVector3 =>
      distance <= 0
        ? { ...from }
        : distance >= length
          ? { ...to }
          : {
              x: lowest.x,
              y: lowest.y + Math.abs(distance - descent),
              z: lowest.z,
            },
    tangent: (distance: number): IAutoMovieVector3 => ({
      x: 0,
      y: distance < descent ? -1 : 1,
      z: 0,
    }),
  };
}

/* Routh, A Treatise on Analytical Statics (1891), ch. X.
 * With b = h/(2a), the length equation is sinh(b)/b = sqrt(L²−v²)/h.
 * Work in fractions of L for the vertex-relative signed arc and its height.
 */
function prepareSlack(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  horizontal: number,
  chord: number,
  length: number,
): ICurve | null {
  const v: number = delta.y / length;
  const h: number = horizontal / length;
  const slack: number = (length - chord) / length;
  const squareExcess: number = (slack / h) * ((1 + chord / length) / h);
  const logRatio: number = Number.isFinite(squareExcess)
    ? Math.log1p(squareExcess) / 2
    : (Math.log(length - Math.abs(delta.y)) +
        Math.log(length) +
        Math.log1p(Math.abs(v))) /
        2 -
      Math.log(horizontal);
  if (!(logRatio > 0 && Number.isFinite(logRatio) && h > 0)) return null;
  const b: number = shape(logRatio);
  const a: number = h / (2 * b);
  const parameter: number = a * length;
  const s0: number = (v - 1) / 2 + v / Math.expm1(2 * b);
  const s1: number = s0 + 1;
  const x0: number = Math.asinh(s0 / a);
  const rise0: number = Math.hypot(a, s0);
  if (
    !(
      parameter > 0 &&
      Number.isFinite(parameter) &&
      Number.isFinite(x0) &&
      s1 > s0
    )
  )
    return null;
  function run(s: number, fraction: number): number {
    const half: number = fraction / (Math.hypot(a, s) + rise0);
    return a * (half < 0.5 ? 2 * Math.atanh(half) : Math.asinh(s / a) - x0);
  }
  function rise(s: number, fraction: number): number {
    return fraction * ((s + s0) / (Math.hypot(a, s) + rise0));
  }
  if (
    !(Math.abs(run(s1, 1) - h) <= 128 * Number.EPSILON * h) ||
    !(Math.abs(rise(s1, 1) - v) <= 128 * Number.EPSILON)
  )
    return null;

  const ux: number = delta.x / horizontal;
  const uz: number = delta.z / horizontal;
  function point(distance: number): IAutoMovieVector3 {
    if (distance <= 0) return { ...from };
    if (distance >= length) return { ...to };
    const fraction: number = distance / length;
    const s: number = s0 + fraction;
    const metres: number = run(s, fraction) * length;
    return {
      x: from.x + ux * metres,
      y: from.y + rise(s, fraction) * length,
      z: from.z + uz * metres,
    };
  }
  return {
    length,
    taut: false,
    parameter,
    lowest: point(-s0 * length),
    point,
    tangent: (distance: number): IAutoMovieVector3 => {
      const s: number = s0 + Math.min(1, Math.max(0, distance / length));
      const norm: number = Math.hypot(a, s);
      const horizontal: number = a / norm;
      return { x: ux * horizontal, y: s / norm, z: uz * horizontal };
    },
  };
}

/* Bracket the monotone length equation. The Taylor lower bound on sinh
 * gives sqrt(6(r−1)); the exponential lower bound gives 2 log(2r)+1.
 */
function shape(logRatio: number): number {
  let low: number = 0;
  let high: number = Math.min(
    Math.sqrt(6 * Math.expm1(logRatio)),
    2 * (logRatio + Math.LN2) + 1,
  );
  for (;;) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) return middle;
    const square: number = middle * middle;
    const value: number =
      middle < 0.01
        ? Math.log1p(
            square *
              (1 / 6 +
                square * (1 / 120 + square * (1 / 5040 + square / 362880))),
          )
        : middle +
          Math.log(-Math.expm1(-2 * middle)) -
          Math.LN2 -
          Math.log(middle);
    if (value === logRatio) return middle;
    if (value < logRatio) low = middle;
    else high = middle;
  }
}
