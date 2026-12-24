import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";

/** Whether a surface owner is outer skin that a lid can pull, neither lining nor lid margin. */
export function humanFacialSkinOwner(owner: string): boolean {
  return !INNER.has(owner) &&
    !HUMAN_MOUTH_LINING_OWNERS.has(owner) &&
    !owner.startsWith("nose.nostril");
}

const INNER: ReadonlySet<string> = new Set([
  "eye.left",
  "eye.right",
  "eye.pocket",
  "eye.pocket.mirror",
  humanEyelidPortBand("eye.pocket"),
  humanEyelidPortBand("eye.pocket.mirror"),
]);
