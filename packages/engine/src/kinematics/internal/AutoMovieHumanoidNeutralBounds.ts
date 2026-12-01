import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalProfile,
} from "@automovie/interface";

import { physicalShapeBoundsImplementation } from "../../physics/internal/physicalShapeBoundsImplementation";
import type { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";

/*
 * Exact neutral bounds of a profile's segments, for sequential body derivation.
 * The geometry stays unchanged after its preparation.
 */
export namespace AutoMovieHumanoidNeutralBounds {
  /*
   * Measure each segment of a profile once, by the segment's index.
   */
  export function prepare(
    profile: IAutoMoviePhysicalProfile,
  ): readonly AutoMovieEngineKinematics.IHumanoidNeutralBounds[] {
    return profile.segments.map(measure);
  }

  /*
   * Measure one segment: every original collider contributes in original
   * shape/component order.
   */
  export function measure(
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
}

/*
 * Preserve the original component update order without a per-shape axis array.
 */
const AXES: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];
