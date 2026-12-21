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
  const floor = points[0]?.y;
  if (floor === undefined || center.y <= floor) return null;
  for (let i = 1; i < points.length; ++i) if (points[i]!.y !== floor) return null;
  const capture = Balance.resolveCapturePoint({ center, velocity, floor });
  if (!capture.success) return null;
  const evaluated = Balance.evaluateSupportMargin(capture.value.capturePoint, points, 0);
  if (evaluated.status === "missingEvidence") return null;
  return evaluated.margin >= 0 ? 0 : -evaluated.margin;
}
