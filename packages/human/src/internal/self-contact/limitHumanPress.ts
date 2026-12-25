import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanTissue } from "./IHumanTissue";

/**
 * How deep two parts may press into each other: what the tissue of both gives
 * way, and the accuracy of the drawn skin.
 *
 * Bone on bone gives nothing, a palm on a belly much, whichever parts they are.
 *
 * @returns Metres, or `null` where the tissue of a side is not known.
 */
export function limitHumanPress(
  first: IHumanTissue | null,
  second: IHumanTissue | null,
): number | null {
  if (first === null || second === null) return null;
  return (
    first.share * first.thickness +
    second.share * second.thickness +
    HUMAN_SKIN_ACCURACY
  );
}
