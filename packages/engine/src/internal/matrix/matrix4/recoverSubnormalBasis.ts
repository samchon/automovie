import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { normalize } from "../../vectors/vector3/normalize";
import { BASIS_ROUNDOFF } from "./BASIS_ROUNDOFF";
import { crossBasisColumn } from "./crossBasisColumn";
import { isSubnormalScale } from "./isSubnormalScale";

/**
 * Recover the direction of the one subnormal basis column.
 *
 * Normalizes that column from its raw entries and, where the other columns
 * allow, rebuilds it or the missing column from a cross product so the basis
 * stays right-handed. Returns `columns` unchanged when not exactly one column
 * is subnormal or the resolved columns form no proper basis.
 */
export function recoverSubnormalBasis(
  matrix: readonly number[],
  scales: readonly [number, number, number],
  columns: readonly (IAutoMovieVector3 | null)[],
): readonly (IAutoMovieVector3 | null)[] {
  const weakAxes: number[] = [0, 1, 2].filter((axis: number): boolean =>
    isSubnormalScale(scales[axis]!),
  );
  if (weakAxes.length !== 1) return columns;
  const weak: number = weakAxes[0]!;
  const at: number = 4 * weak;
  const direction: IAutoMovieVector3 = normalize({
    x: matrix[at]!,
    y: matrix[at + 1]!,
    z: matrix[at + 2]!,
  });
  const result: (IAutoMovieVector3 | null)[] = columns.slice();
  result[weak] = direction;
  const next: number = (weak + 1) % 3;
  const after: number = (weak + 2) % 3;
  if (scales[next] === 0 && scales[after] === 0) return result;

  const missing: number =
    columns[0] === null
      ? 0
      : columns[1] === null
        ? 1
        : columns[2] === null
          ? 2
          : -1;
  if (missing < 0) {
    const alignment: number = dot(
      columns[next]!,
      columns[after]!,
    );
    if (Math.abs(alignment) > BASIS_ROUNDOFF) return columns;
  }
  const replace: number = missing < 0 ? weak : missing;
  const cross: IAutoMovieVector3 = crossBasisColumn(result, replace);
  if (length(cross) <= BASIS_ROUNDOFF) return columns;
  const normal: IAutoMovieVector3 = normalize(cross);
  // The two strong axes determine handedness only when the represented
  // weak axis agrees with their cyclic cross product.
  if (
    missing < 0 &&
    dot(normal, direction) <= BASIS_ROUNDOFF
  )
    return columns;
  result[replace] = normal;
  if (missing >= 0)
    result[weak] = normalize(
      crossBasisColumn(result, weak),
    );
  return result;
}
