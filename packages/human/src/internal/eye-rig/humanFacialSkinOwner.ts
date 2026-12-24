import { HUMAN_EYE_POCKET_OWNERS } from "../skin-rig/HUMAN_EYE_POCKET_OWNERS";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";

/** Whether a surface owner is outer skin that a lid can pull, and no lining. */
export function humanFacialSkinOwner(owner: string): boolean {
  return !HUMAN_EYE_POCKET_OWNERS.has(owner) &&
    !HUMAN_MOUTH_LINING_OWNERS.has(owner) &&
    !owner.startsWith("nose.nostril");
}
