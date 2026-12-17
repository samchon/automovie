import type { PhysicalContactBindingAdmissionTarget } from "./PhysicalContactBindingAdmissionTarget";

export function hasPhysicalContactBindingAdmissionRelationships(
  target: PhysicalContactBindingAdmissionTarget,
): boolean {
  return !!(target?.bindings?.length || target?.pointBounds?.length);
}
