import type {
  IAutoMovieModelAnchor,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  acosBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { axis } from "../rigid-transforms/transform";
import { cross, dot, length, normalize, subtract } from "../vectors/vector3";

/** Project Rodrigues' rotation on the plane normal. Only roots, extrema and interval ends can win. */
export function turnToPlane(
  origin: IAutoMovieVector3, about: IAutoMovieVector3, arm: IAutoMovieVector3, plane: IAutoMovieTransform,
  shortest: boolean = false, within?: IAutoMovieModelAnchor.ITurns,
): number {
  const direction = normalize(about);
  const normal = axis(plane, "y");
  const min = within?.min ?? (shortest ? -180 : 0);
  const max = within?.max ?? (shortest ? 180 : 360);
  if (
    !length(direction) ||
    min < -360 ||
    min > max ||
    max > 360 ||
    (within &&
    shortest)
  )
    throw new RangeError("Invalid turn axis or limits");
  const axial = dot(normal, direction) * dot(direction, arm);
  const a = dot(normal, arm) - axial;
  const b = dot(normal, cross(direction, arm));
  const c = dot(normal, subtract(plane.translation, origin)) - axial;
  const radius = hypotBinary64(a, b);
  // Projected plane-turn radius or offset can overflow to Infinity.
  if (radius === Infinity || Math.abs(c) === Infinity)
    throw new RangeError("Unrepresentable plane turn");
  const start = Math.max(min, Math.min(0, max));
  if (start === 0) {
    if (a === c) return 0;
    // At rest the rotated point is `origin + arm`; the axial term cancels analytically.
    const restGap: number = dot(
      normal,
      subtract(arm, subtract(plane.translation, origin)),
    );
    const scale: number = Math.max(
      Math.abs(origin.x), Math.abs(origin.y), Math.abs(origin.z),
      Math.abs(arm.x), Math.abs(arm.y), Math.abs(arm.z),
      Math.abs(plane.translation.x), Math.abs(plane.translation.y), Math.abs(plane.translation.z),
    );
    if (Math.abs(restGap) <= 8 * Number.EPSILON * scale) return 0;
  }
  if (!radius) {
    if (within) return start;
    throw new RangeError("The point's circle misses the plane");
  }
  const phase = atan2Binary64(b, a) * (180 / Math.PI);
  let best = Infinity;
  if (Math.abs(c) <= radius) {
    const offset = acosBinary64(c / radius) * (180 / Math.PI);
    for (const root of [phase - offset, phase + offset])
      for (const angle of [root, root - 360, root + 360])
        if (angle >= min && angle <= max && Math.abs(angle) < Math.abs(best))
          best = angle;
    if (best !== Infinity) return best;
  }
  if (!within) throw new RangeError("The point's circle misses the plane");
  let distance = Infinity;
  for (
    const angle of
    [min, max, phase - 360, phase - 180, phase, phase + 180, phase + 360]
  ) {
    if (angle < min || angle > max) continue;
    const radians = angle * (Math.PI / 180);
    const gap = Math.abs(
      a * cosBinary64(radians) + b * sinBinary64(radians) - c,
    );
    if (
      gap < distance ||
      (gap === distance &&
      Math.abs(angle) < Math.abs(best))
    ) {
      distance = gap;
      best = angle;
    }
  }
  return best;
}
