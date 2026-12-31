import type { IHumanSkinNode } from "./IHumanSkinNode";
import { HUMAN_FINGER_FORMS } from "./limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./limb/HUMAN_TOE_FORMS";

const [thumb, ...fingers]: string[] = Object.keys(HUMAN_FINGER_FORMS);
const toes: string[] = Object.keys(HUMAN_TOE_FORMS);

function share(fraction: number, ...of: string[]): IHumanSkinNode.IRadius {
  return { share: fraction, of, refine: true };
}

/**
 * The section guides and the solid composition use the same rounds.
 *
 * Estimates are fractions of the limiting half breadth. The head seams
 * close over 1 mm and the ear cuts over 0.4 mm at the reference breadths.
 * The nasal wall crosses the cheek over one reference head cell. Local
 * relief turns back over one eighth of its supporting half breadth.
 */
export const HUMAN_SKIN_JOINS = {
  neck: share(0.3569, "head"),
  shoulder: share(0.2298, "arm"),
  hip: share(0.1836, "leg"),
  groin: share(0.0514, "leg"),
  ankle: share(1.2117, "foot"),
  ear: share(0.5091, "ear"),
  earCut: share(0.4 / 13.7, "ear"),
  nose: share(1.4 / 16.3, "nose"),
  columella: share(0.2, "nose"),
  noseWing: share(0.3, "nose"),
  nostrilCut: share(0.11, "nostril"),
  lips: share(1 / 25, "lips"),
  lids: share(1 / 15.85, "lids"),
  thumb: share(0.9804, thumb!),
  fingers: { ...share(1.269, ...fingers), fingerWebs: true },
  toes: share(1.1377, ...toes),
  nail: (name: string): IHumanSkinNode.IRadius => share(0.5, name),
  relief: (name: string): IHumanSkinNode.IRadius => share(1 / 8, name),
} as const;
