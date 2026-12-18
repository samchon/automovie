import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISmoothSample } from "../optimization/ISmoothSample";
import { minimizeSmooth } from "../optimization/minimizeSmooth";

/**
 * Find the control point of a quadratic Bezier that leaves its start and
 * reaches its end in the given directions, with NaN where none is found.
 *
 * GarmentCode d449629979 (MIT), `pygarment/garmentcode/edge_factory.py`,
 * `curve_from_tangents` and `_fit_tangents`: starting from the guess, in shares
 * of the chord, lessen the squared distance between both unit tangents and
 * their targets. One direction leaves the control point free along a line, and
 * the guess then decides where on it the search ends. The exact gradient
 * replaces the source's forward difference.
 *
 * @param start Direction of travel at `from` in degrees, or `null`.
 * @param end Direction of travel at `to` in degrees, or `null`.
 * @param guess Shares of the chord along it and to its left.
 */
export function fitGarmentTangents(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  start: number | null,
  end: number | null,
  guess: readonly [number, number],
): IAutoMovieVector2 {
  const x: number = to.x - from.x;
  const y: number = to.y - from.y;
  const chord: number = Math.atan2(y, x);
  const targets = [start, end].map((degrees): readonly [number, number] | null => {
    if (degrees === null) return null;
    const angle: number = degrees * Math.PI / 180 - chord;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const control: number[] | null = minimizeSmooth(([u, v]): ISmoothSample => {
    const first = measure(u!, v!, targets[0]!);
    const last = measure(1 - u!, -v!, targets[1]!);
    return {
      value: first.value + last.value,
      gradient: [first.x - last.x, first.y - last.y],
    };
  }, guess);
  const [along, left] = control ?? [NaN, NaN];
  return { x: from.x + along! * x - left! * y, y: from.y + along! * y + left! * x };
}

/** Squared distance of a vector's direction from a target, and its gradient. */
function measure(
  x: number,
  y: number,
  target: readonly [number, number] | null,
): { value: number; x: number; y: number } {
  if (!target) return { value: 0, x: 0, y: 0 };
  const length: number = Math.hypot(x, y);
  const [u, v] = [x / length, y / length];
  const share: number = u * target[0] + v * target[1];
  return {
    value: (u - target[0]) ** 2 + (v - target[1]) ** 2,
    x: -2 * (target[0] - share * u) / length,
    y: -2 * (target[1] - share * v) / length,
  };
}
