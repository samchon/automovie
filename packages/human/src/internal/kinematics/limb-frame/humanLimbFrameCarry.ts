import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanLimbFrameOrthogonal } from "./humanLimbFrameOrthogonal";
import { humanLimbFrameUnit } from "./humanLimbFrameUnit";

/**
 * The in-plane axis carried from a plane of normal `from` to one of normal
 * `to`: the least rotation between the normals, about their cross product.
 */
export function humanLimbFrameCarry(
  u: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const a: AutoMovieVector3Tuple = humanLimbFrameUnit(from);
  const b: AutoMovieVector3Tuple = humanLimbFrameUnit(to);
  const k: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(a, b);
  const c: number = AutoMovieCoreSolidVector.dot(a, b);
  const s: number = AutoMovieCoreSolidVector.norm(k);
  if (s < 1e-12) return humanLimbFrameOrthogonal(u, b);
  // Rodrigues' rotation by the angle between the normals about k / |k|.
  const axis: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    k,
    1 / s,
  );
  const turned: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(u, c),
      AutoMovieCoreSolidVector.scale(
        AutoMovieCoreSolidVector.cross(axis, u),
        s,
      ),
    ),
    AutoMovieCoreSolidVector.scale(
      axis,
      AutoMovieCoreSolidVector.dot(axis, u) * (1 - c),
    ),
  );
  return humanLimbFrameOrthogonal(turned, b);
}
