import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieExportObservation } from "@automovie/interface";

import { measureLength3 } from "./measureLength3";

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
  const a: Vector = [matrix[0]!, matrix[1]!, matrix[2]!];
  const b: Vector = [matrix[4]!, matrix[5]!, matrix[6]!];
  const c: Vector = [matrix[8]!, matrix[9]!, matrix[10]!];
  // The cofactor matrix is A^-T times the determinant. With the sign taken out, the
  // common factor changes neither an angle nor a ratio of lengths.
  const hand: number = dot(a, cross(b, c)) < 0 ? -1 : 1;
  const dual: [Vector, Vector, Vector] = [
    scaled(cross(b, c), hand),
    scaled(cross(c, a), hand),
    scaled(cross(a, b), hand),
  ];
  let angle: number = 0;
  let turned: number = 0;
  let ratio: number = 0;
  let flattened: number = 0;
  for (let i: number = 0; 3 * i < normals.length; ++i) {
    const n: Vector = [
      normals[3 * i]!,
      normals[3 * i + 1]!,
      normals[3 * i + 2]!,
    ];
    const t: Vector = [
      tangents[4 * i]!,
      tangents[4 * i + 1]!,
      tangents[4 * i + 2]!,
    ];
    const sign: number = tangents[4 * i + 3]!;
    const normal: Vector = unit(move(dual, n));
    const first: Vector = unit(move([a, b, c], t));
    const second: Vector = scaled(cross(normal, first), sign);
    const along: Vector = flat(move(dual, t), normal);
    const across: Vector = flat(move(dual, scaled(cross(n, t), sign)), normal);
    const between: number = Math.max(turn(first, along), turn(second, across));
    if (between > angle) {
      angle = between;
      turned = i;
    }
    const lengths: [number, number] = [
      measureLength3(...along),
      measureLength3(...across),
    ];
    const difference: number = 1 - Math.min(...lengths) / Math.max(...lengths);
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

type Vector = [number, number, number];

function cross(p: Vector, q: Vector): Vector {
  return [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
}

function dot(p: Vector, q: Vector): number {
  return p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
}

/** Angle between two directions, exact near zero as well. */
function turn(p: Vector, q: Vector): number {
  return AutoMovieGeometryMath.atan2(measureLength3(...cross(p, q)), dot(p, q));
}

function scaled(p: Vector, factor: number): Vector {
  return [p[0] * factor, p[1] * factor, p[2] * factor];
}

function unit(p: Vector): Vector {
  return scaled(p, 1 / measureLength3(...p));
}

/** The part of a vector in the plane of a unit normal. */
function flat(p: Vector, normal: Vector): Vector {
  const height: number = dot(p, normal);
  return [
    p[0] - height * normal[0],
    p[1] - height * normal[1],
    p[2] - height * normal[2],
  ];
}

function move(columns: readonly [Vector, Vector, Vector], p: Vector): Vector {
  const [x, y, z]: readonly [Vector, Vector, Vector] = columns;
  return [
    x[0] * p[0] + y[0] * p[1] + z[0] * p[2],
    x[1] * p[0] + y[1] * p[1] + z[1] * p[2],
    x[2] * p[0] + y[2] * p[1] + z[2] * p[2],
  ];
}
