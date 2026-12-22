import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import { captureEdges } from "../body-solve/captureEdges";
import type { IBodyDemand } from "../body-solve/IBodyDemand";
import { supportEdges } from "../body-solve/supportEdges";
import type { readSupport } from "./readSupport";

/**
 * Metres by which a body would have to step to come to rest, null where its
 * bearings or its height do not tell.
 *
 * @param coming When its bearings change from then on and what bears it after each
 *   change. A body that is outside its present support may still come to rest on
 *   the contacts that it is about to make.
 */
export function balanceSample(
  center: Vector,
  velocity: Vector,
  supports: readonly NonNullable<ReturnType<typeof readSupport>>[],
  coming?: Pick<Parameters<typeof captureEdges>[0], "time" | "changes" | "bear">,
): number | null {
  let points: readonly Vector[];
  if (supports.length === 0) return null;
  if (supports.length === 1) {
    points = supports[0]!.patch;
  } else {
    const merged: Vector[] = [];
    for (let i = 0; i < supports.length; ++i) {
      const patch = supports[i]!.patch;
      for (let j = 0; j < patch.length; ++j) merged.push(patch[j]!);
    }
    points = merged;
  }
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < points.length; ++i) {
    const { y } = points[i]!;
    if (y < low) low = y;
    if (y > high) high = y;
  }
  if (center.y <= high) return null;
  // The pendulum pivots between the lowest and the highest contact plane.
  // Its length moves the capture point along one segment, on which the
  // distance to the convex support is convex. The two ends bound it.
  const lowest = outside(center, velocity, points, low);
  const highest = lowest === null || low === high ? lowest : outside(center, velocity, points, high);
  if (lowest === null || highest === null) return null;
  const now = Math.max(lowest, highest);
  if (now === 0 || !coming) return now;
  // Past a corner the edges measure less than the distance. The contacts to come
  // thus only take off the share by which they open the edges, and none takes off nothing.
  const reached = captureEdges({ ...coming, points, height: center.y - high });
  const present = supportEdges(points);
  function left(floor: number, distance: number): number {
    const still = beyond(center, velocity, reached, floor);
    return still === 0 ? 0 : distance * Math.min(1, still / beyond(center, velocity, present, floor));
  }
  return Math.max(left(low, lowest), left(high, highest));
}

function outside(center: Vector, velocity: Vector, points: readonly Vector[], floor: number): number | null {
  const capture = Balance.resolveCapturePoint({ center, velocity, floor });
  if (!capture.success) return null;
  const evaluated = Balance.evaluateSupportMargin(capture.value.capturePoint, points, 0);
  if (evaluated.status === "missingEvidence") return null;
  return evaluated.margin >= 0 ? 0 : -evaluated.margin;
}

function beyond(center: Vector, velocity: Vector, edges: readonly IBodyDemand.IEdge[], floor: number): number {
  const capture = Balance.resolveCapturePoint({ center, velocity, floor });
  if (!capture.success) return Infinity;
  const { x, z } = capture.value.capturePoint;
  return edges.reduce((most, { normal, offset }) => Math.max(most, normal.x * x + normal.z * z - offset), 0);
}
