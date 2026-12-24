import type { IHumanSkinNode } from "./IHumanSkinNode";

const pair = (child: IHumanSkinNode, radius: number = 0): IHumanSkinNode => ({ type: "pair", radius, child });
const union = (radius: number, ...children: IHumanSkinNode[]): IHumanSkinNode => ({ type: "union", radius, children });
const cut = (radius: number, ...children: IHumanSkinNode[]): IHumanSkinNode => ({ type: "difference", radius, children });
/** A digit with its nail. */
const digit = (name: string): IHumanSkinNode => union(2.5, name, `${name}Nail`);

/**
 * How the parts of every person's skin join. Parts with a reflection are the
 * left ones.
 *
 * Own: two skins pass into each other as widely as the fold between them does:
 * the armpit and the groin 20 mm, the foot under the ankle 40 mm, the fingers
 * and the toes at their webs 10 mm, the thumb 16 mm and a nail in its bank
 * 2.5 mm. The fingers join the hand one by one, since an edge between two of
 * them would run on into the web. The toes lie so close that they would pass
 * into each other by that radius, so they join by a small one first. The ear
 * rises steeply from the head, and its root is a groove 7 mm wide. The lids and
 * the lips lie on the skin of the head, so their join only closes the seam. A
 * steep join narrower than the cells of the coarser part would break into teeth.
 */
export const HUMAN_SKIN_ASSEMBLY: IHumanSkinNode = union(20,
  cut(0.4,
    // The neck of the trunk ends inside the head, so the mouth opens both.
    union(20, "trunk",
      // The rim of the nostril is round. The other cuts are sharp.
      cut(6,
        // The ear covers the walls of its hollow in the head.
        union(7, cut(0.4, union(1, "head", "lips", pair("lids")), pair("earHollow")), pair("ear")),
        pair("nostril"))),
    pair("globe"),
    "lipSlit",
    // Drawn from the size of the mouth where the surface is built.
    "mouth.sac"),
  pair(union(10, union(16, "arm", digit("thumb")), ...["index", "middle", "ring", "pinky"].map(digit))),
  pair(union(10, union(40, "leg", "foot"), union(3, ...["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"].map(digit))), 5.6),
);
