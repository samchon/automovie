
import { powBinary64 } from "../../binary64/binary64Operations";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

/** Read the cubic's point and two derivatives in its unit parameter. */
export function jet(
  patch: IAutoMovieConicHermite.IPatch,
  t: number,
): [number, number, number, number, number, number] {
  const s: number = 1 - t;
  const basis: number[][] = [
    [powBinary64(s, 3), 3 * t * s * s, 3 * t * t * s, powBinary64(t, 3)],
    [-3 * s * s, 3 * s * s - 6 * t * s, 6 * t * s - 3 * t * t, 3 * t * t],
    [6 * s, 18 * t - 12, 6 - 18 * t, 6 * t],
  ];
  const d: [number, number, number] = [0, 0, 0];
  const n: [number, number][] = [
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  for (let order: number = 0; order < 3; order++)
    for (let i: number = 0; i < 4; i++) {
      const weight: number = basis[order]![i]! * patch.weights[i]!;
      d[order]! += weight;
      n[order]![0] += weight * patch.points[i]![0];
      n[order]![1] += weight * patch.points[i]![1];
    }
  const values: [number, number][] = [
    [n[0]![0] / d[0], n[0]![1] / d[0]],
    [0, 0],
    [0, 0],
  ];
  for (let coordinate: number = 0; coordinate < 2; coordinate++) {
    values[1]![coordinate] =
      (n[1]![coordinate]! - values[0]![coordinate]! * d[1]) / d[0];
    values[2]![coordinate] =
      (n[2]![coordinate]! -
        2 * values[1]![coordinate]! * d[1] -
        values[0]![coordinate]! * d[2]) /
      d[0];
  }
  return [
    patch.extent - patch.deficit * values[0]![0],
    patch.height * values[0]![1],
    -patch.deficit * values[1]![0],
    patch.height * values[1]![1],
    -patch.deficit * values[2]![0],
    patch.height * values[2]![1],
  ];
}
