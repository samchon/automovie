import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { humanSegmentFrameMatrix } from "../../kinematics/segment-frame/humanSegmentFrameMatrix";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * Compute the minimal-geodesic SO(3) rotation matrix taking unit vector `from`
 * to unit vector `to` with zero axial roll about `from` (Rodrigues' formula).
 *
 * Mathematical basis (`Derived`):
 * - For non-antiparallel unit vectors (`1 + from . to > 1e-12`), sets
 *   `c = from x to`, `k = 1 / (1 + from . to)`, and applies
 *   `R e = e + c x e + k (c x (c x e))`, the exact closed-form minimal turn
 *   on `SO(3)` (avoiding trigonometric round-off and preserving axial roll).
 * - For antiparallel unit vectors (`1 + from . to <= 1e-12`), constructs a
 *   deterministic unit axis `u` orthogonal to `from` and returns the 180-degree
 *   half-turn `R e = 2 (u . e) u - e`, preserving `R^T R = I` and `det(R) = +1`.
 */
export function humanMinimalArcRotation(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieMatrix3Tuple {
  const a: AutoMovieVector3Tuple = humanSegmentFrameUnit(from);
  const b: AutoMovieVector3Tuple = humanSegmentFrameUnit(to);
  const dot: number = AutoMovieEngineSolidVector.dot(a, b);
  if (1 + dot <= 1e-12) {
    const pick: AutoMovieVector3Tuple =
      Math.abs(a[0]) <= Math.abs(a[1]) && Math.abs(a[0]) <= Math.abs(a[2])
        ? [1, 0, 0]
        : Math.abs(a[1]) <= Math.abs(a[2])
          ? [0, 1, 0]
          : [0, 0, 1];
    const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieEngineSolidVector.cross(a, pick),
    );
    function halfTurn(e: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const proj: number = 2 * AutoMovieEngineSolidVector.dot(axis, e);
      return [
        proj * axis[0] - e[0],
        proj * axis[1] - e[1],
        proj * axis[2] - e[2],
      ];
    }
    return humanSegmentFrameMatrix({
      origin: [0, 0, 0],
      axes: [halfTurn([1, 0, 0]), halfTurn([0, 1, 0]), halfTurn([0, 0, 1])],
    });
  }

  const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(a, b);
  const k: number = 1 / (1 + dot);
  function column(e: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.add(
      AutoMovieEngineSolidVector.add(e, AutoMovieEngineSolidVector.cross(c, e)),
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.cross(
          c,
          AutoMovieEngineSolidVector.cross(c, e),
        ),
        k,
      ),
    );
  }
  return humanSegmentFrameMatrix({
    origin: [0, 0, 0],
    axes: [column([1, 0, 0]), column([0, 1, 0]), column([0, 0, 1])],
  });
}
