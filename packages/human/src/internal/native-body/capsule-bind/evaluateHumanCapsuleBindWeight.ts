import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSkinStepPrepareRamp } from "../../anatomical-support/skin-step/humanSkinStepPrepareRamp";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";
import type { IHumanCapsuleBindStep } from "./IHumanCapsuleBindStep";
import { humanCapsulePolylineDistance } from "./humanCapsulePolylineDistance";

/**
 * Evaluate the child-joint linear-blend skinning weight `w in [0, 1]` at a
 * vertex `p` from normalized capsule-distance contest and longitudinal axis
 * projection.
 *
 * Mathematical basis (`Derived` structure with `Source`/`ESTIMATE` step
 * coefficients):
 * - Let `d_c(p)` be the Euclidean distance to the moving bone polyline and
 *   `d_{r,k}(p)` the distance to rival polyline `k`, normalized by their local
 *   skin depths `R_c > 0` and `R_{r,k} > 0`.
 * - Contest margin: `c(p) = min_k(d_{r,k}(p) / R_{r,k}) - d_c(p) / R_c`.
 * - Longitudinal reach along the proximal bone unit axis `a`:
 *   `u(p) = ((p - o_0) · a) / R_c`.
 * - Child weight: `w(p) = S_contest(c(p)) * S_along(u(p))`, where `S` is the
 *   monotone `C^2` quintic smoothstep on `[-1, 1] -> [0, 1]`.
 * - Properties: `0 <= w(p) <= 1` everywhere, yielding an exact two-frame
 *   partition of unity `(1 - w(p)) + w(p) = 1` between parent and child rigid
 *   frames; monotonically non-decreasing in rival distance and longitudinal
 *   distal coordinate.
 */
export function evaluateHumanCapsuleBindWeight(
  point: AutoMovieVector3Tuple,
  chain: readonly AutoMovieVector3Tuple[],
  rivals: readonly (readonly AutoMovieVector3Tuple[])[],
  chainRadius: number,
  rivalRadii: readonly number[],
  contest: IHumanCapsuleBindStep,
  along: IHumanCapsuleBindStep,
  ramp: (x: number) => number = humanSkinStepPrepareRamp(),
): number {
  if (!(chainRadius > 0))
    throw new Error("capsule bind requires positive chain skin depth");
  if (rivals.length === 0 || rivals.length !== rivalRadii.length)
    throw new Error("capsule bind requires matching non-empty rivals and radii");
  for (const r of rivalRadii)
    if (!(r > 0))
      throw new Error("capsule bind requires positive rival skin depth");
  if (!(contest.half > 0) || !(along.half > 0))
    throw new Error("capsule bind steps require positive half-widths");
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieGeometrySolidVector.sub(chain[1]!, chain[0]!),
  );
  let minRival: number = Infinity;
  for (let k: number = 0; k < rivals.length; ++k) {
    const normalized: number =
      humanCapsulePolylineDistance(point, rivals[k]!) / rivalRadii[k]!;
    if (normalized < minRival) minRival = normalized;
  }
  const contestValue: number =
    minRival - humanCapsulePolylineDistance(point, chain) / chainRadius;
  const runValue: number =
    AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(point, chain[0]!),
      axis,
    ) / chainRadius;
  const contestShare: number = ramp(
    Math.max(-1, Math.min(1, (contestValue - contest.at) / contest.half)),
  );
  const runShare: number = ramp(
    Math.max(-1, Math.min(1, (runValue - along.at) / along.half)),
  );
  return contestShare * runShare;
}
