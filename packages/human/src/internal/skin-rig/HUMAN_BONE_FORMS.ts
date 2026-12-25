import type { IHumanBoneForm } from "./IHumanBoneForm";

/**
 * The bone inside each segment of a person, by the segment's name without its side.
 *
 * The shares of the neck, the trunk, the shoulder, the arm, the leg and the head are the outer
 * radius of the bone against that of the skin in the layered cylinders of the source. Ribs and
 * pelvis count as one ring of bone.
 *
 * ESTIMATE: the source has one cylinder for a whole arm and a whole leg, so the bone of the shin
 * is moved toward its bare face. The direction is that of the shin in `HUMAN_LEG_FORM`, and the
 * way leaves about 4 mm of skin over it on a shin of mean girth. The jaw takes the share of the
 * head. Hand, foot and digits are in no cylinder of the source. Their shares are chosen by the
 * tissue of a palm, 2.75 mm over a hand of 28 mm (`SKIN_PRESSED`), and by a phalanx of about 10 mm
 * in a finger of 17 mm.
 *
 * @reference [Coccarelli et al., "An advanced computational bioheat transfer model for a human body
 *   with an embedded systemic circulation", 2016](https://doi.org/10.1007/s10237-015-0751-4): the
 *   radii of bone and skin of each segment
 */
export const HUMAN_BONE_FORMS: Readonly<Record<string, IHumanBoneForm>> = {
  hips: { bone: 8.3 / 12.6 },
  spine: { bone: 8.3 / 12.6 },
  chest: { bone: 8.9 / 12.9 },
  upperChest: { bone: 8.9 / 12.9 },
  neck: { bone: 1.9 / 5.8 },
  head: { bone: 7.6 / 8, ends: true },
  jaw: { bone: 7.6 / 8, ends: true },
  Shoulder: { bone: 3.7 / 4.6 },
  UpperArm: { bone: 1.5 / 4.2 },
  LowerArm: { bone: 1.5 / 4.2 },
  Hand: { bone: 0.8 },
  UpperLeg: { bone: 2.2 / 5.5 },
  LowerLeg: { bone: 2.2 / 5.5, toward: { direction: 125.9, share: 0.5 } },
  Foot: { bone: 0.8 },
  Toes: { bone: 0.6 },
  ...Object.fromEntries(
    ["Thumb", "Index", "Middle", "Ring", "Little"].flatMap((digit) =>
      ["Metacarpal", "Proximal", "Intermediate", "Distal"].map(
        (bone): [string, IHumanBoneForm] => [
          `${digit}${bone}`,
          { bone: bone === "Metacarpal" ? 0.8 : 0.6 },
        ],
      ),
    ),
  ),
};
