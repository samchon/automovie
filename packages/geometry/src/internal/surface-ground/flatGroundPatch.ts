import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import type { IFlatGroundPatch } from "./IFlatGroundPatch";
import { planeHeight } from "./planeHeight";

/**
 * Derive the centered tilted plane frame and 2D patch outline for a hole-free flat
 * (`constant` or `plane`) ground geometry.
 *
 * For height `y(x, z) = originHeight + slopeX * x + slopeZ * z`, the upward plane normal is
 * proportional to `(-slopeX, 1, -slopeZ)`. The patch frame is placed at the midpoint of the
 * boundary's `X` and `Z` extents with `+Y` aligned to that normal via shortest-arc rotation,
 * and every boundary corner is rotated into the patch's local `XZ` plane.
 *
 * @returns `null` when the ground has holes or a non-planar height rule.
 */
export function flatGroundPatch(
  ground: IAutoMovieEnvironmentGroundGeometry,
): IFlatGroundPatch | null {
  const { rule, boundary, holes } = ground;
  if (
    holes.length > 0 ||
    (rule.kind !== "constant" && rule.kind !== "plane")
  )
    return null;
  const slopeX: number = rule.kind === "plane" ? rule.slopeX : 0;
  const slopeZ: number = rule.kind === "plane" ? rule.slopeZ : 0;
  const originHeight: number =
    rule.kind === "plane" ? rule.originHeight : rule.value;
  const height = ({ x, z }: IAutoMovieEnvironmentPlanPoint): number =>
    planeHeight(originHeight, slopeX, slopeZ, x, z);
  const xs: readonly number[] = boundary.map(
    (corner: IAutoMovieEnvironmentPlanPoint): number => corner.x,
  );
  const zs: readonly number[] = boundary.map(
    (corner: IAutoMovieEnvironmentPlanPoint): number => corner.z,
  );
  const x: number = (Math.min(...xs) + Math.max(...xs)) / 2;
  const z: number = (Math.min(...zs) + Math.max(...zs)) / 2;
  const frame: IAutoMovieRigidTransform = {
    position: { x, y: height({ x, z }), z },
    rotation: shortestArcBetween(
      { x: 0, y: 1, z: 0 },
      { x: -slopeX, y: 1, z: -slopeZ },
    ),
  };
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    frame.rotation,
  );
  return {
    frame,
    surface: {
      type: "patch",
      outline: boundary.map(
        (corner: IAutoMovieEnvironmentPlanPoint): { x: number; z: number } => {
          const own: IAutoMovieVector3 =
            AutoMovieGeometryQuaternion.rotateVector(back, {
              x: corner.x - x,
              y: height(corner) - frame.position.y,
              z: corner.z - z,
            });
          return { x: own.x, z: own.z };
        },
      ),
    },
  };
}
