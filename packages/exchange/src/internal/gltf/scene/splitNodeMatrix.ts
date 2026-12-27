import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieMatrix4,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ISplitNodeMatrix } from "./ISplitNodeMatrix";

/**
 * Splits a column-major node matrix into translation, rotation and scale.
 *
 * A mirrored matrix gets a negative X scale, because a rotation cannot mirror. A
 * shear has no such parts, so the rebuilt matrix then differs. Sixteen float
 * roundings stay below the compared 2^-20 of the largest basis element.
 *
 * @reference Khronos glTF 2.0 specification, section 3.5.3 "Transformations".
 */
export function splitNodeMatrix(matrix: readonly number[]): ISplitNodeMatrix {
  const [a, b, c, , d, e, f, , g, h, i]: readonly number[] = matrix;
  const mirrored: boolean =
    a! * (e! * i! -
      f! * h!) - d! * (b! * i! -
      c! * h!) + g! * (b! * f! -
      c! * e!) <
    0;
  const basis: number[] = [...matrix];
  if (mirrored)
    for (let row: number = 0; row < 3; ++row) basis[row] = -basis[row]!;
  const parts: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieGeometryMatrix4.decompose(basis);
  const transform: IAutoMovieTransform = {
    translation: parts.position,
    rotation: parts.rotation,
    scale: mirrored ? { ...parts.scale, x: -parts.scale.x } : parts.scale,
  };
  const rebuilt: number[] = AutoMovieGeometryMatrix4.compose(
    transform.translation,
    transform.rotation,
    transform.scale,
  );
  const limit: number =
    (1 / (1 << 20)) *
    Math.max(...[a, b, c, d, e, f, g, h, i].map((value): number => Math.abs(value!)));
  return {
    transform,
    exact: matrix.every(
      (value: number, place: number): boolean =>
        Math.abs(value - rebuilt[place]!) <= limit,
    ),
  };
}
