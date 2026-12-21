import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { readSupport } from "./readSupport";

export function balanceSample(
  center: Vector,
  velocity: Vector,
  supports: readonly NonNullable<ReturnType<typeof readSupport>>[],
): number | null {
  const points = supports.flatMap((support) => support.patch);
  const floor = points[0]?.y;
  if (floor === undefined || points.some((p) => p.y !== floor) || center.y <= floor) return null;
  const capture = Balance.resolveCapturePoint({ center, velocity, floor });
  if (!capture.success) return null;
  const evaluated = Balance.evaluateSupportMargin(capture.value.capturePoint, points, 0);
  if (evaluated.status === "missingEvidence") return null;
  return evaluated.margin >= 0 ? 0 : -evaluated.margin;
}
