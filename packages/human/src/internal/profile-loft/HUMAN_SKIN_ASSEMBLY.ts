import type { IHumanSkinNode } from "./IHumanSkinNode";
import { HUMAN_FINGER_FORMS } from "./limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./limb/HUMAN_TOE_FORMS";

type IRadius = IHumanSkinNode.IBlend["radius"];

const pair = (child: IHumanSkinNode, radius: IRadius = 0): IHumanSkinNode => ({
  type: "pair",
  radius,
  child,
});
const union = (
  radius: IRadius,
  ...children: IHumanSkinNode[]
): IHumanSkinNode => ({
  type: "union",
  radius,
  children,
});
const cut = (radius: IRadius, ...children: IHumanSkinNode[]): IHumanSkinNode => ({
  type: "difference",
  radius,
  children,
});
const share = (part: number, ...of: string[]): IRadius => ({ share: part, of });
/** A digit with its nail. */
const digit = (name: string): IHumanSkinNode => union(
  share(0.5, `${name}Nail`),
  name,
  `${name}Nail`,
);

const [THUMB, ...FINGERS]: string[] = Object.keys(HUMAN_FINGER_FORMS);
const TOES: readonly string[] = Object.keys(HUMAN_TOE_FORMS);

/**
 * The seam of a part that lies on the skin of the head, and of a cut with a sharp rim.
 *
 * ESTIMATE: 1 and 0.4 mm on a woman whose lids are 15.85 mm long from their middle to a corner.
 */
const SEAM = {
  lay: share(1 / 15.85, "lids"),
  cut: share(0.4 / 15.85, "lids"),
} as const;

/**
 * How the parts of every person's skin join. Parts with a reflection are the
 * left ones.
 *
 * ESTIMATE: two skins pass into each other as widely as the fold between them
 * does. Each width is a share of the half breadth of the smaller part: of the
 * arm at the armpit, the thigh at the groin, the neck, the ankle, the smallest
 * finger or toe at the webs, the thumb, half the ear and half the nose. The
 * shares were read on one woman. The fingers join the hand one by one, since an
 * edge between two of them would run on into the web. The toes lie so close that
 * they would pass into each other by that width, so they join by a small one
 * first, which is still wider than their cells, so the crease between two of them
 * does not break into teeth. The root of the helix runs into the head almost flat, so the join of the
 * ear is several cells wide. A share is the greatest width of a join: beside the
 * folds of the ear the loft makes it narrower by itself. The lids
 * and the lips lie on the skin of the head, so their join only closes the seam. A
 * steep join narrower than the cells of the coarser part would break into teeth. A
 * cut is as sharp as the rim of a lid, the sharpest edge of the skin.
 */
export const HUMAN_SKIN_ASSEMBLY: IHumanSkinNode = union(share(0.1836, "leg"),
  union(share(0.2298, "arm"),
    cut(SEAM.cut,
      // The neck of the trunk ends inside the head, so the mouth opens both.
      union(share(0.3569, "head"), "trunk",
        // The rim of the nostril is round, but not so wide that it takes the columella between both. The other cuts are sharp.
        cut(share(0.11, "nostril"),
          // The ear joins the whole head, and the part of its hollow outside it is cut away. In the hollow its own skin stays.
          cut(SEAM.cut,
            union(share(0.5091, "ear"),
              // The walls of the nose run out into the cheek, the columella goes round into the lip and the tip, and the wing into both, with a shallow groove over it.
              union(share(0.3, "nose"),
                union(share(0.2, "nose"), union(share(0.5, "nose"), union(SEAM.lay, "head", "lips", pair("lids")), "nose"), "columella"),
                pair("noseWing")),
              pair("ear")),
            cut(0, pair("earHollow"), pair("ear"))),
          pair("nostril"))),
      pair("globe"),
      "lipSlit",
      // Drawn from the size of the mouth where the surface is built.
      "mouth.sac"),
    pair(union(share(1.269, ...FINGERS), union(share(0.9804, THUMB!), "arm", digit(THUMB!)), ...FINGERS.map(digit)))),
  pair(union(share(1.1377, ...TOES), union(share(1.2117, "foot"), "leg", "foot"), union(share(0.5, ...TOES), ...TOES.map(digit))),
    share(0.0514, "leg")),
);
