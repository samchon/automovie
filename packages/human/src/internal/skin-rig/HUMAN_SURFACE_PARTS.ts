import type { IHumanSurfacePart } from "./IHumanSurfacePart";

/** A tendon or flexion crease keeps the side and number of its digit. */
function digitRelief(name: string, digit: IHumanSurfacePart): Record<string, IHumanSurfacePart> {
  const [left, right] = digit.owners;
  return {
    [name]: digit,
    [`${name}Extensor`]: {
      owners: [`${left}.extensor`, `${right}.extensor`],
      region: digit.region,
    },
    [`${name}Crease`]: {
      owners: [`${left}.crease`, `${right}.crease`],
      region: digit.region,
    },
  };
}

const toe = (number: 1 | 2 | 3 | 4 | 5): IHumanSurfacePart =>
  ({ owners: [`toe.left.${number}`, `toe.right.${number}`], region: "foot" });

const finger = (name: string): IHumanSurfacePart =>
  ({ owners: [`finger.left.${name}`, `finger.right.${name}`], region: "hand" });

/**
 * The parts that the assembly of a skin joins, by their names there.
 *
 * The rig, the appearance, the hair and the garments read what a part is from
 * this table and never from the spelling of its owner. The nail of a digit takes
 * the record of the digit.
 */
export const HUMAN_SURFACE_PARTS: Readonly<Record<string, IHumanSurfacePart>> = {
  trunk: { owners: ["trunk"], region: "trunk" },
  costalMargin: { owners: ["costal.left", "costal.right"], region: "trunk" },
  umbilicus: { owners: ["umbilicus"], region: "trunk" },
  scapula: { owners: ["scapula.left", "scapula.right"], region: "trunk" },
  spinalGroove: { owners: ["spinal.groove"], region: "trunk" },
  head: { owners: ["head.mass"], region: "head" },
  nose: { owners: ["nose"], region: "head" },
  noseTip: { owners: ["nose.tip"], region: "head" },
  noseWing: { owners: ["nose.wing.left", "nose.wing.right"], region: "head" },
  noseRim: { owners: ["nose.rim.left", "nose.rim.right"], region: "head" },
  columella: { owners: ["nose.columella"], region: "head" },
  lips: { owners: ["lips"], region: "head" },
  lids: { owners: ["eyelid.left", "eyelid.right"], region: "head" },
  ear: { owners: ["auricle.left", "auricle.right"], region: "ear" },
  helix: { owners: ["auricle.left.helix", "auricle.right.helix"], region: "ear" },
  helixGroove: { owners: ["auricle.left.scapha", "auricle.right.scapha"], region: "ear" },
  conchaBack: { owners: ["auricle.left.back", "auricle.right.back"], region: "ear" },
  concha: {
    owners: ["auricle.left.concha", "auricle.right.concha"],
    region: "ear",
    opening: "ear",
  },
  earCanal: {
    owners: ["auricle.left.canal", "auricle.right.canal"],
    region: "ear",
    opening: "ear",
  },
  earHollow: {
    owners: ["auricle.left.hollow", "auricle.right.hollow"],
    region: "ear",
    opening: "ear",
  },
  globe: {
    owners: ["eye.pocket.mirror", "eye.pocket"],
    region: "head",
    opening: "eye",
  },
  nostril: {
    owners: ["nose.nostril.left", "nose.nostril.right"],
    region: "head",
    opening: "nose",
  },
  lipSlit: { owners: ["mouth.slit"], region: "head", opening: "mouth" },
  "mouth.sac": { owners: ["mouth.sac"], region: "head", opening: "mouth" },
  olecranon: { owners: ["arm.left.olecranon", "arm.right.olecranon"], region: "arm" },
  cubitalCrease: { owners: ["arm.left.cubital", "arm.right.cubital"], region: "arm" },
  thenarPad: { owners: ["hand.left.thenar", "hand.right.thenar"], region: "hand" },
  arm: { owners: ["arm.left", "arm.right"], region: "arm" },
  ...digitRelief("thumb", finger("thumb")),
  ...digitRelief("index", finger("index")),
  ...digitRelief("middle", finger("middle")),
  ...digitRelief("ring", finger("ring")),
  ...digitRelief("pinky", finger("pinky")),
  leg: { owners: ["leg.left", "leg.right"], region: "leg" },
  patella: { owners: ["leg.left.patella", "leg.right.patella"], region: "leg" },
  infrapatellarHollow: {
    owners: ["leg.left.infrapatellar", "leg.right.infrapatellar"],
    region: "leg",
  },
  navicular: { owners: ["leg.left.navicular", "leg.right.navicular"], region: "foot" },
  archRecess: { owners: ["leg.left.arch", "leg.right.arch"], region: "foot" },
  foot: { owners: ["leg.left.foot", "leg.right.foot"], region: "foot" },
  ...digitRelief("bigtoe", toe(1)),
  ...digitRelief("indextoe", toe(2)),
  ...digitRelief("middletoe", toe(3)),
  ...digitRelief("ringtoe", toe(4)),
  ...digitRelief("littletoe", toe(5)),
};
