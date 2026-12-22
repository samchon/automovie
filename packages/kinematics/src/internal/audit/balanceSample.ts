import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { readSupport } from "./readSupport";

export function balanceSample(
  center: Vector,
  velocity: Vector,
  supports: readonly NonNullable<ReturnType<typeof readSupport>>[],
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
  if (lowest === null || low === high) return lowest;
  const highest = outside(center, velocity, points, high);
  return highest === null ? null : Math.max(lowest, highest);
}

function outside(center: Vector, velocity: Vector, points: readonly Vector[], floor: number): number | null {
  const capture = Balance.resolveCapturePoint({ center, velocity, floor });
  if (!capture.success) return null;
  const evaluated = Balance.evaluateSupportMargin(capture.value.capturePoint, points, 0);
  if (evaluated.status === "missingEvidence") return null;
  return evaluated.margin >= 0 ? 0 : -evaluated.margin;
}
