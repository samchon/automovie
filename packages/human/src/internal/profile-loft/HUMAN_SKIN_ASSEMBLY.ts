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

const hand: IHumanSkinNode.IBlend = {
  type: "union",
  radius: { share: 1.269, of: FINGERS, fingerWebs: true },
  children: [union(share(0.9804, THUMB!), "arm", digit(THUMB!)), ...FINGERS.map(digit)],
};

/**
 * ESTIMATE: close a seam in 1 mm and round a cut in 0.4 mm at the reference
 * breadths of the lids (31.7 mm), mouth (50 mm) and ear (27.4 mm). Each
 * opening scales with its own breadth, subject to its own cell size.
 */
const cheek = union(share(1 / 15.85, "lids"),
  union(share(1 / 25, "lips"), "head", "lips"),
  pair("lids"));

// The nasal wall crosses the strip shared by the cheek and lower lid.
// ESTIMATE: round that seam over one reference head cell (1.4 mm on a
// 32.6 mm nose). The columella and wings have room for wider joins.
const nose = union(share(0.3, "nose"),
  union(share(0.2, "nose"), union(share(1.4 / 16.3, "nose"), cheek, "nose"), "columella"),
  pair("noseWing"));

// Cut away only the part of the hollow outside the ear's own skin.
const head = cut(share(0.11, "nostril"),
  cut(share(0.4 / 13.7, "ear"),
    union(share(0.5091, "ear"), nose, pair("ear")),
    cut(0, pair("earHollow"), pair("ear"))),
  pair("nostril"));

// The trunk ends inside the head. Open both before cutting the oral lining.
const sockets = cut(share(0.4 / 15.85, "lids"),
  union(share(0.3569, "head"), "trunk", head), pair("globe"));

// The slit continues into the oral lining. Join those walls with the same
// transition as the lips, then round just the exposed rim of the opening.
const mouth = union(share(1 / 25, "lips"), "lipSlit", "mouth.sac");

/**
 * How the parts of every person's skin join. Parts with a reflection are the
 * left ones.
 *
 * ESTIMATE: two skins pass into each other as widely as the fold between them
 * does. Each width is a share of the half breadth of the smaller part: of the
 * arm at the armpit, the thigh at the groin, the neck, the ankle, the smallest
 * finger or toe at the webs, the thumb, half the ear and half the nose. The
 * shares were read on one woman. The fingers join the hand one by one, since an
 * edge between two of them would run on into the web. Bound that round by the
 * narrowest free shaft gap so successive blends leave room for the palm between
 * the fingers even when their girths outgrow their spacing. The toes lie so close that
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
    cut(share(0.4 / 25, "lips"), sockets, mouth),
    pair(hand)),
  pair(union(share(1.1377, ...TOES), union(share(1.2117, "foot"), "leg", "foot"), union(share(0.5, ...TOES), ...TOES.map(digit))),
    share(0.0514, "leg")),
);
