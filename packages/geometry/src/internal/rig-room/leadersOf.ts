import type { RigCoupling } from "./RigCoupling";
import { coordinatesOf } from "./coordinatesOf";
import { followersOf } from "./followersOf";

/**
 * List the coordinates from which a coupling gives the value of one of its followers.
 *
 * @param follower One of `followersOf`. For any other coordinate the list is empty.
 */
export function leadersOf(
  coupling: RigCoupling,
  follower: number,
): readonly number[] {
  if (!followersOf(coupling).includes(follower)) return [];
  if (coupling.type === "sum")
    return coordinatesOf(coupling).filter((one) => one !== follower);
  if (coupling.type === "swing") return [coupling.ball, coupling.ball + 1];
  return "leader" in coupling ? [coupling.leader] : [];
}
