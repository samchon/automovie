import type { RigCoupling } from "./RigCoupling";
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
    return [
      ...new Set([...coupling.coordinates, ...(coupling.times ?? [])]),
    ].filter((one) => one >= 0 && one !== follower);
  if (coupling.type === "swing") return [coupling.ball, coupling.ball + 1];
  return "leader" in coupling ? [coupling.leader] : [];
}
