import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { physicalShapeBoundsImplementation } from "../../physics/internal/physicalShapeBoundsImplementation";
import type { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";

/*
 * Operation-owned exact neutral segment bounds for sequential body derivation.
 * Ordinary reads are fresh; an optional prepared handle shares the bounds its
 * profile's segments were measured with once at preparation. Geometry stays
 * unchanged until release.
 */
export namespace AutoMovieHumanoidNeutralBounds {
  /*
   * Start a bounds epoch, measuring each segment of the profile once.
   */
  export function prepare(
    profile: IAutoMoviePhysicalProfile,
  ): AutoMovieEngineKinematics.IPreparedHumanoidNeutralBounds {
    const bounds: Map<
      IAutoMoviePhysicalSegment,
      AutoMovieEngineKinematics.IHumanoidNeutralBounds
    > = new Map();
    for (const segment of profile.segments)
      bounds.set(segment, calculate(segment));
    return { profile, bounds };
  }

  /*
   * Read fresh independent vectors, optionally sharing a live epoch.
   */
  export function read(
    profile: IAutoMoviePhysicalProfile,
    segment: IAutoMoviePhysicalSegment,
    handle?: AutoMovieEngineKinematics.IPreparedHumanoidNeutralBounds,
  ): AutoMovieEngineKinematics.IHumanoidNeutralBounds {
    if (handle === undefined) return calculate(segment);
    const bounds: AutoMovieEngineKinematics.IHumanoidNeutralBounds | undefined =
      handle.profile === profile ? handle.bounds.get(segment) : undefined;
    if (bounds === undefined)
      throw new Error(
        "Neutral bounds need their live unchanged profile and segment",
      );
    return { min: { ...bounds.min }, max: { ...bounds.max } };
  }

  /*
   * End the epoch and invalidate every later read; repeated release is
   * harmless.
   */
  export function release(
    handle: AutoMovieEngineKinematics.IPreparedHumanoidNeutralBounds,
  ): void {
    handle.bounds.clear();
  }
}

/*
 * Preserve the original component update order without a per-shape axis array.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

/*
 * Every original collider contributes in original shape/component order.
 */
function calculate(
  segment: IAutoMoviePhysicalSegment,
): AutoMovieEngineKinematics.IHumanoidNeutralBounds {
  const bounds: AutoMovieEngineKinematics.IHumanoidNeutralBounds = {
    min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity },
  };
  for (const shape of segment.shapes) {
    const next: AutoMovieEngineKinematics.IHumanoidNeutralBounds =
      physicalShapeBoundsImplementation.physicalShapeBounds(
        segment.neutral,
        shape,
      );
    for (const axis of AXES) {
      bounds.min[axis] = Math.min(bounds.min[axis], next.min[axis]);
      bounds.max[axis] = Math.max(bounds.max[axis], next.max[axis]);
    }
  }
  return bounds;
}
