import { INTERACTION_MESH_CONDITIONING_DISTANCE } from "./INTERACTION_MESH_CONDITIONING_DISTANCE";
import { INTERACTION_MESH_CONDITIONING_CURVATURE } from "./INTERACTION_MESH_CONDITIONING_CURVATURE";

/**
 * The IPC conditioning scale, using the deformation diagonal in place of
 * lumped nodal mass.
 */
export function interactionMeshStiffnessFloor(
  background: number,
  extent: number,
  activation: number,
): number {
  const distance: number = Math.min(
    activation / 2,
    INTERACTION_MESH_CONDITIONING_DISTANCE * extent,
  );
  const ratio: number = (distance - activation) / distance;
  const curvature: number =
    -2 * Math.log(distance / activation) - 4 * ratio + ratio * ratio;
  // Our signed altitude already has a unit derivative at the reference
  // face with the largest double area. IPC's squared distance needs the
  // extra derivative factor at this point.
  return (INTERACTION_MESH_CONDITIONING_CURVATURE * background) / curvature;
}
