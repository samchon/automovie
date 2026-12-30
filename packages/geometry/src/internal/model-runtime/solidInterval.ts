import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { quadraticRoots } from "../polynomial-roots/quadraticRoots";
import { squareOf } from "../scalar-arithmetic/squareOf";
import { sumRemainder } from "../scalar-arithmetic/sumRemainder";
import { add, dot, normalize, scale } from "../vectors/vector3";

/**
 * Where a line enters and leaves a solid, clipped at each of its half-spaces. Both ways are
 * signed, so a line that begins inside enters behind its origin.
 *
 * @reference [three.js](https://github.com/mrdoob/three.js): a ray against a box
 */
export function solidInterval(
  shape: IAutoMoviePhysicalShape, origin: IAutoMovieVector3, direction: IAutoMovieVector3,
): {
  enter: number; exit: number; enterTail: number; exitTail: number;
  entryPoint: IAutoMovieVector3; exitPoint: IAutoMovieVector3;
  entryNormal: IAutoMovieVector3; exitNormal: IAutoMovieVector3;
} | null {
  // Intersect near the solid. At a distant ray origin the quadratic can
  // lose the entire squared radius and both slab times can round alike.
  const shift = Math.max(0, -dot(origin, direction) / dot(direction, direction));
  if (shift > 0) origin = add(origin, scale(direction, shift));
  let enter = -Infinity;
  let exit = Infinity;
  let entryNormal: IAutoMovieVector3 = direction;
  let exitNormal: IAutoMovieVector3 = direction;
  if (shape.kind === "hull") {
    for (const { normal, offset } of readPhysicalShapeHull(shape).faces)
      if (!clip(normal, offset)) return null;
  } else if (shape.kind === "box") {
    for (const axis of ["x", "y", "z"] as const) {
      const normal = { x: 0, y: 0, z: 0 };
      normal[axis] = 1;
      if (
        !clip(normal, shape.halfExtents[axis]) ||
        !clip(scale(normal, -1), shape.halfExtents[axis])
      )
        return null;
    }
  } else {
    const half = shape.kind === "sphere" ? 0 : shape.halfLength;
    const radius2 = shape.radius * shape.radius;
    enter = Infinity;
    exit = -Infinity;
    if (half) {
      const { x, z } = direction;
      for (const t of quadraticRoots(
        x * x + z * z,
        2 * (origin.x * x + origin.z * z),
        squareOf(origin.x) + squareOf(origin.z) - radius2,
      )) {
        const p = add(origin, scale(direction, t));
        if (Math.abs(p.y) <= half) keep(t, { ...p, y: 0 });
      }
    }
    for (const end of half ? [-half, half] : [0]) {
      const p = { ...origin, y: origin.y - end };
      for (
        const t of
        quadraticRoots(
          dot(direction, direction),
          2 * dot(p, direction),
          dot(p, p) - radius2,
        )
      ) {
        const offset = add(p, scale(direction, t));
        if (end * offset.y >= 0) keep(t, offset);
      }
    }
  }
  if (!(enter < exit && exit >= -shift)) return null;
  const start = shift + enter;
  const end = shift + exit;
  return {
    enter: start, exit: end,
    enterTail: sumRemainder(shift, enter, start),
    exitTail: sumRemainder(shift, exit, end),
    entryPoint: add(origin, scale(direction, enter)),
    exitPoint: add(origin, scale(direction, exit)),
    entryNormal, exitNormal,
  };

  function clip(normal: IAutoMovieVector3, offset: number): boolean {
    const slope: number = dot(normal, direction);
    const gap: number = offset - dot(normal, origin);
    if (slope === 0) return gap >= 0;
    const t: number = gap / slope;
    if (slope < 0 && t > enter) {
      enter = t;
      entryNormal = normal;
    } else if (slope > 0 && t < exit) {
      exit = t;
      exitNormal = normal;
    }
    return enter < exit && exit >= -shift;
  }

  function keep(t: number, normal: IAutoMovieVector3): void {
    if (t < enter) {
      enter = t;
      entryNormal = normalize(normal);
    }
    if (t > exit) {
      exit = t;
      exitNormal = normalize(normal);
    }
  }
}
