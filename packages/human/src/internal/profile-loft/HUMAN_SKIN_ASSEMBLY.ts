import { HUMAN_SKIN_JOINS } from "./HUMAN_SKIN_JOINS";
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
const share = (part: number, ...of: string[]): IRadius => ({ share: part, of, refine: true });
// Cut the crease through the extensor before seating the plate.
const raised = (host: IHumanSkinNode, name: string): IHumanSkinNode =>
  union(HUMAN_SKIN_JOINS.relief(name), host, name);
const recessed = (host: IHumanSkinNode, name: string): IHumanSkinNode =>
  cut(HUMAN_SKIN_JOINS.relief(name), host, name);
const digit = (name: string): IHumanSkinNode => union(
  HUMAN_SKIN_JOINS.nail(`${name}Nail`),
  recessed(raised(name, `${name}Extensor`), `${name}Crease`),
  `${name}Nail`,
);

const [THUMB, ...FINGERS]: string[] = Object.keys(HUMAN_FINGER_FORMS);
const TOES: readonly string[] = Object.keys(HUMAN_TOE_FORMS);

// Cut each valley only from the completed extremity on its own side.
// A later digit union would fill a cut made on the parent alone.
function openWebs(parent: IHumanSkinNode, digits: readonly string[]): IHumanSkinNode {
  return digits.slice(0, -1).reduce<IHumanSkinNode>(
    (skin, first) => recessed(skin, `${first}Web`), parent,
  );
}

const arm = recessed(raised(raised("arm", "olecranon"), "thenarPad"), "cubitalCrease");
const foot = recessed(raised("foot", "navicular"), "archRecess");

const hand: IHumanSkinNode.IBlend = {
  type: "union",
  radius: HUMAN_SKIN_JOINS.fingers,
  children: [union(HUMAN_SKIN_JOINS.thumb, arm, digit(THUMB!)), ...FINGERS.map(digit)],
};

const cheek = union(HUMAN_SKIN_JOINS.lids,
  union(HUMAN_SKIN_JOINS.lips, "head", "lips"),
  pair("lids"));

// The nasal wall crosses the strip shared by the cheek and lower lid.
// ESTIMATE: round that seam over one reference head cell (1.4 mm on a
// 32.6 mm nose). The columella and wings have room for wider joins.
const dorsum = union(HUMAN_SKIN_JOINS.nose, cheek, "nose");
const lobule = union(share(1 / 16.3, "nose"), dorsum, "noseTip");
const nose = union(share(0.6 / 16.3, "nose"),
  union(HUMAN_SKIN_JOINS.noseWing,
    union(HUMAN_SKIN_JOINS.columella, lobule, "columella"),
    pair("noseWing")),
  pair("noseRim"));

// The pinna shields the shell from the head clearance cut. The concha
// cuts the plate itself. The meatus then enters its exposed floor.
const pinna = cut(HUMAN_SKIN_JOINS.earCut,
  union(share(1 / 13.7, "ear"),
    union(share(2.5 / 13.7, "ear"), "ear", "conchaBack"),
    "helix"),
  "helixGroove");
const ears = cut(HUMAN_SKIN_JOINS.earCut,
  union(HUMAN_SKIN_JOINS.ear, nose, pair(pinna)),
  cut(0, pair("earHollow"), pair(pinna)));
const bowls = cut(HUMAN_SKIN_JOINS.earCut, ears, pair("concha"));
const head = cut(HUMAN_SKIN_JOINS.nostrilCut,
  cut(HUMAN_SKIN_JOINS.earCut, bowls, pair("earCanal")),
  pair("nostril"));

// The paired blades lie on the rib cage. The groove between the
// erectors stays central even when the armholes differ. ESTIMATE the
// transition widths at a quarter of each half span, narrower under
// the patellar pole where the ligament returns to the tibia.
const back = cut(share(0.25, "spinalGroove"),
  union(share(0.25, "scapula"), "trunk", pair("scapula")),
  "spinalGroove");
const torso = recessed(
  union(HUMAN_SKIN_JOINS.relief("costalMargin"), back, pair("costalMargin")),
  "umbilicus",
);
const knee = cut(share(0.2, "infrapatellarHollow"),
  union(share(0.25, "patella"), "leg", "patella"),
  "infrapatellarHollow");

// The trunk ends inside the head. Open both before cutting the oral lining.
const sockets = cut(share(0.4 / 15.85, "lids"),
  union(HUMAN_SKIN_JOINS.neck, torso, head), pair("globe"));

// The slit continues into the oral lining. Join those walls with the same
// transition as the lips, then round just the exposed rim of the opening.
const mouth = union(HUMAN_SKIN_JOINS.lips, "lipSlit", "mouth.sac");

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
export const HUMAN_SKIN_ASSEMBLY: IHumanSkinNode = union(HUMAN_SKIN_JOINS.hip,
  union(HUMAN_SKIN_JOINS.shoulder,
    cut(share(0.4 / 25, "lips"), sockets, mouth),
    pair(openWebs(hand, [THUMB!, ...FINGERS]))),
  pair(openWebs(union(HUMAN_SKIN_JOINS.toes,
    union(HUMAN_SKIN_JOINS.ankle, knee, foot),
    union(share(0.5, ...TOES), ...TOES.map(digit))), TOES),
  HUMAN_SKIN_JOINS.groin),
);
