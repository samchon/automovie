import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieExportObservation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far a stretched placement separates the stored tangent frame from the gradients
 * of the texture axes, which place a relief on the drawn surface.
 *
 * With the linear part `A` of the placement, a reader draws with the unit axes
 * `T = A t` and `B = (A^-T n x T) w`. The gradients of the two axes move with
 * `A^-T` and lie in the surface after their part along the normal is removed. A
 * stretched direction then has a flatter relief, which unit axes do not show.
 *
 * @param matrix Column-major 4 by 4 placement that keeps a volume. In a mirrored one
 *   a reader's `B` points against its gradient, so the angle is half a turn.
 * @returns The largest angle between an axis and its gradient, and the largest relative
 *   difference between the lengths of the two gradients
 * @reference glTF 2.0, section 3.7.2.1 "Meshes", https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#meshes-overview
 */
export function measureGltfFrameStretch(
  matrix: readonly number[],
  normals: ArrayLike<number>,
  tangents: ArrayLike<number>,
): IAutoMovieExportObservation[] {
  const a: IAutoMovieVector3 = { x: matrix[0]!, y: matrix[1]!, z: matrix[2]! };
  const b: IAutoMovieVector3 = { x: matrix[4]!, y: matrix[5]!, z: matrix[6]! };
  const c: IAutoMovieVector3 = { x: matrix[8]!, y: matrix[9]!, z: matrix[10]! };
  // The cofactor matrix is A^-T times the determinant. With the sign taken out, the
  // common factor changes neither an angle nor a ratio of lengths.
  const hand: number =
    AutoMovieGeometryVector3.dot(a, AutoMovieGeometryVector3.cross(b, c)) < 0
      ? -1
      : 1;
  const d0: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(b, c),
    hand,
  );
  const d1: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(c, a),
    hand,
  );
  const d2: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(a, b),
    hand,
  );
  const dual: readonly number[] = [
    d0.x, d0.y, d0.z, 0,
    d1.x, d1.y, d1.z, 0,
    d2.x, d2.y, d2.z, 0,
    0, 0, 0, 1,
  ];
  let angle: number = 0;
  let turned: number = 0;
  let ratio: number = 0;
  let flattened: number = 0;
  for (let i: number = 0; 3 * i < normals.length; ++i) {
    const n: IAutoMovieVector3 = {
      x: normals[3 * i]!,
      y: normals[3 * i + 1]!,
      z: normals[3 * i + 2]!,
    };
    const t: IAutoMovieVector3 = {
      x: tangents[4 * i]!,
      y: tangents[4 * i + 1]!,
      z: tangents[4 * i + 2]!,
    };
    const sign: number = tangents[4 * i + 3]!;
    const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryMatrix4.transformDirection(dual, n),
    );
    const first: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryMatrix4.transformDirection(matrix, t),
    );
    const second: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.cross(normal, first),
      sign,
    );
    const dualT: IAutoMovieVector3 =
      AutoMovieGeometryMatrix4.transformDirection(dual, t);
    const along: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      dualT,
      normal,
      -AutoMovieGeometryVector3.dot(dualT, normal),
    );
    const dualBitangent: IAutoMovieVector3 =
      AutoMovieGeometryMatrix4.transformDirection(
        dual,
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.cross(n, t),
          sign,
        ),
      );
    const across: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      dualBitangent,
      normal,
      -AutoMovieGeometryVector3.dot(dualBitangent, normal),
    );
    const between: number = Math.max(
      AutoMovieGeometryVector3.angleBetween(first, along),
      AutoMovieGeometryVector3.angleBetween(second, across),
    );
    if (between > angle) {
      angle = between;
      turned = i;
    }
    const alongLen: number = AutoMovieGeometryVector3.length(along);
    const acrossLen: number = AutoMovieGeometryVector3.length(across);
    const difference: number =
      1 - Math.min(alongLen, acrossLen) / Math.max(alongLen, acrossLen);
    if (difference > ratio) {
      ratio = difference;
      flattened = i;
    }
  }
  return [
    {
      type: "measured",
      metric: "angle-rad",
      maximum: angle,
      bound: null,
      witness: ["vertex", String(turned)],
    },
    {
      type: "measured",
      metric: "scale",
      maximum: ratio,
      bound: null,
      witness: ["vertex", String(flattened)],
    },
  ];
}
