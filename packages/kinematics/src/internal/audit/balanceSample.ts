import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import type { readSupport } from "./readSupport";

type Supports = readonly NonNullable<ReturnType<typeof readSupport>>[];

/**
 * How a moving body presses on its support or where it comes to rest.
 *
 * A capture point leaves the standing foot in the middle of an ordinary step, so
 * it bounds only an end or a rest. The centre of pressure bounds every instant
 * between: outside of the support the body would tip over an edge.
 *
 * @reference Kajita et al., "Biped walking pattern generation by using preview
 * control of zero-moment point", ICRA 2003, equations 11 and 12.
 * @reference IHMC Open Robotics Software 4d2cfccb, CoPTrajectoryGenerator.java and
 * CapturePointTools.java:39-50, 248-255.
 */
export namespace balanceSample {
  /** Metres by which the capture point lies outside, null without a support or height. */
  export function capture(
    center: Vector,
    velocity: Vector,
    supports: Supports,
  ): number | null {
    return outside(center, supports, (floor) => {
      const captured = Balance.resolveCapturePoint({ center, velocity, floor });
      return captured.success ? captured.value.capturePoint : null;
    });
  }

  /** Metres by which the centre of pressure lies outside, null without a support or height. */
  export function pressure(
    center: Vector,
    acceleration: Vector,
    supports: Supports,
  ): number | null {
    const load: number = Gravity.STANDARD + acceleration.y;
    return outside(center, supports, (floor) => {
      const lever: number = (center.y - floor) / load;
      return load > 0
        ? {
            x: center.x - acceleration.x * lever,
            y: floor,
            z: center.z - acceleration.z * lever,
          }
        : null;
    });
  }
}

function outside(
  center: Vector,
  supports: Supports,
  at: (floor: number) => Vector | null,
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
  function measure(floor: number): number | null {
    const point = at(floor);
    const evaluated = point && Balance.evaluateSupportMargin(point, points, 0);
    if (!evaluated || evaluated.status === "missingEvidence") return null;
    return evaluated.margin >= 0 ? 0 : -evaluated.margin;
  }
  // The pendulum pivots between the lowest and the highest contact plane.
  // Its length moves the point along one segment, on which the distance to
  // the convex support is convex. The two ends bound it.
  const lowest = measure(low);
  if (lowest === null || low === high) return lowest;
  const highest = measure(high);
  return highest === null ? null : Math.max(lowest, highest);
}
