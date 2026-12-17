import type {
  IAutoMovieGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalDirection } from "../../rigid-transforms/rigidTransform/prepareLocalDirection";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IModelBounds } from "../IModelBounds";
import type { IModelSolid } from "../IModelSolid";
import { supportModelSolid } from "./supportModelSolid";

/** What bounds are measured of: solids and drawn surfaces, each in its frame. */
export interface IModelBounded {
  /** The solids with their frames in the measured space. */
  readonly solids: Iterable<readonly [IModelSolid, IAutoMovieRigidTransform]>;

  /** The drawn surfaces with their frames in the measured space. */
  readonly drawn: Iterable<
    readonly [IAutoMovieGeometry, IAutoMovieRigidTransform]
  >;
}

/**
 * The exact axis-aligned bounds of placed shapes, or `null` when there are
 * none.
 *
 * A solid's follow `support_map_aabb` of Parry `b3c3584ce9`,
 * `src/bounding_volume/aabb_utils.rs` (Apache-2.0).
 */
export function measureModelBounds(shapes: IModelBounded): IModelBounds | null {
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const [solid, frame] of shapes.solids) {
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      preparePoint(frame);
    const turn: (direction: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareLocalDirection(frame);
    for (const axis of ["x", "y", "z"] as const)
      for (const sign of [1, -1]) {
        const value: number = place(
          supportModelSolid(solid, turn({ x: 0, y: 0, z: 0, [axis]: sign })),
        )[axis];
        if (sign > 0) max[axis] = Math.max(max[axis], value);
        else min[axis] = Math.min(min[axis], value);
      }
  }
  for (const [geometry, frame] of shapes.drawn) {
    if (geometry.type !== "mesh") continue;
    const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      preparePoint(frame);
    const positions: readonly number[] = geometry.mesh.positions;
    for (let i: number = 0; i < positions.length; i += 3) {
      const point: IAutoMovieVector3 = place({
        x: positions[i]!,
        y: positions[i + 1]!,
        z: positions[i + 2]!,
      });
      for (const axis of ["x", "y", "z"] as const) {
        min[axis] = Math.min(min[axis], point[axis]);
        max[axis] = Math.max(max[axis], point[axis]);
      }
    }
  }
  return min.x > max.x ? null : { min, max };
}
