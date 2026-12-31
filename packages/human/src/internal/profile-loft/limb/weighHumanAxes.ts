import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_SQUARE_LIMITS } from "./HUMAN_SQUARE_LIMITS";

/**
 * Logarithmic response of a polar radius to its horizontal half axis.
 * The response to the other axis is its complement by homogeneity.
 * Inputs are the direction cosines divided by their half axes.
 */
export function weighHumanAxes(square: number, trunk: boolean): (x: number, y: number) => number {
  if (square === 0) return (x, y) => x * x / (x * x + y * y);
  if (!trunk) {
    if (square > 0) {
      const p = 1 / (0.5 - AutoMovieGeometryMath.log(1 + square) / Math.LN2);
      return (x, y) => {
        const a = Math.abs(x);
        const b = Math.abs(y);
        if (a === b) return 0.5;
        const q = AutoMovieGeometryMath.pow(Math.min(a, b) / Math.max(a, b), p);
        return (a > b ? 1 : q) / (1 + q);
      };
    }
    return (x, y) => {
      const horizontal = x * x / (x * x + y * y);
      const wave = 4 * square * horizontal * (1 - horizontal);
      return horizontal + 2 * wave * (2 * horizontal - 1) / (1 + wave);
    };
  }
  const q = 1 + Math.max(square, HUMAN_SQUARE_LIMITS[0]);
  const k = square > 0 ? 2 / (q * q) - 1 : 2 * q * q - 1;
  return (x, y) => {
    const a = x * x;
    const b = y * y;
    const sum = a + b;
    const off = (a - b) / sum;
    const product = 4 * a * b / (sum * sum);
    if (square > 0) {
      const root = Math.sqrt(off * off + product * k * k);
      return a / sum * (1 + (off + 2 * k * k * b / sum) / root) / (1 + root);
    }
    const root = Math.sqrt(k * k + (1 - k * k) * product);
    const weight = a / sum * (1 + (1 - (1 - k * k) * off) / root) / (1 + root);
    if (square >= HUMAN_SQUARE_LIMITS[0]) return weight;
    // The inward continuation extends each ray by its own tangent.
    const beyond = square - HUMAN_SQUARE_LIMITS[0];
    const slope = (root - k) / (root * (1 - k));
    return weight + beyond * k * (1 + k) * product * off /
      (root * root * root * (q + beyond * slope));
  };
}
