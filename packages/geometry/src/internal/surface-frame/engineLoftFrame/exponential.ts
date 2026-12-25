import { multiply } from "./multiply";
import {
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../../binary64/binary64Operations";

/** Build a rotation vector's matrix by Rodrigues' formula. */
export function exponential(p: readonly [number, number, number]): number[][] {
  const angle: number = hypotBinary64(p[0], p[1], p[2]);
  // sin(a)/a and (1 - cos(a))/a^2, by series near zero.
  const A: number =
    angle < 1e-6 ? 1 - angle ** 2 / 6 : sinBinary64(angle) / angle;
  const B: number =
    angle < 1e-6 ? 0.5 - angle ** 2 / 24 : (1 - cosBinary64(angle)) / angle ** 2;
  const [x, y, z] = p;
  const K: number[][] = [
    [0, -z, y],
    [z, 0, -x],
    [-y, x, 0],
  ];
  const K2: number[][] = multiply(K, K);
  return [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map(
      (j: number): number =>
        (i === j ? 1 : 0) + A * K[i]![j]! + B * K2[i]![j]!,
    ),
  );
}
