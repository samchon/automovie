import type { HumanWeaponGirthGirthRadii } from "./HumanWeaponGirthGirthRadii";

/*
 * A chain capsule's radius at a share of its axis from its first end.
 * Parameter radii: The capsule's two end radii, equal for one radius.
 * Parameter share: 0 at the first end, 1 at the other.
 * Returns: Metres.
 */
export function humanWeaponGirth(radii: HumanWeaponGirthGirthRadii, share: number): number {
  return radii[0] + (radii[1] - radii[0]) * share;
}
