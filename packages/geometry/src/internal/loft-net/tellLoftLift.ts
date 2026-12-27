import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";

/**
 * Tell how high over the skins a crossing stands.
 *
 * It is as far from the one as from the other. A crossing on a line along a part names the foot of
 * that line on the part itself, so the other part tells its height.
 *
 * @param places Closest place on every part, as `meetLoftStands` and `leaveLoftStand` find them.
 */
export function tellLoftLift(
  places: readonly ILoftPlace[],
  comes: ILoftSkinNet.IComing | null,
): number {
  return Math.max(0, places[comes ? 1 - comes.which : 0]!.distance);
}
