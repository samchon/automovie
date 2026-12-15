import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { interpolatePhysicalIcpPlannerTools } from "./interpolatePhysicalIcpPlannerTools";

export function midPhysicalIcpPlannerToolsFeet(
  left: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  right: AutoMovieCorePhysicalPlanarPolygon.IFrame,
  fallback: AutoMovieCorePhysicalPlanarPolygon.IFrame,
): AutoMovieCorePhysicalPlanarPolygon.IFrame {
  const origin: AutoMovieCorePhysicalIcpPlannerTools.IFloor = interpolatePhysicalIcpPlannerTools(
    left.origin,
    right.origin,
    0.5,
  );

  // The reference's x axis is (-v_y, v_x) for v = right - left in its z-up
  // frame, where y is left; on the floor that y is -z, so the axis is
  // (v_z, -v_x) in world x and z.
  const v: AutoMovieCorePhysicalIcpPlannerTools.IFloor = {
    x: right.origin.x - left.origin.x,
    z: right.origin.z - left.origin.z,
  };
  const axis: AutoMovieCorePhysicalIcpPlannerTools.IFloor = {
    x: v.z,
    z: -v.x,
  };
  const length2: number = axis.x * axis.x + axis.z * axis.z;
  if (length2 < 1.0e-7) return { origin, forward: { ...fallback.forward } };
  const length: number = Math.sqrt(length2);
  return { origin, forward: { x: axis.x / length, z: axis.z / length } };
}
