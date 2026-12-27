import type { IHumanSurfacePart } from "./IHumanSurfacePart";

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
  head: { owners: ["head.mass"], region: "head" },
  nose: { owners: ["nose"], region: "head" },
  noseWing: { owners: ["nose.wing.left", "nose.wing.right"], region: "head" },
  columella: { owners: ["nose.columella"], region: "head" },
  lips: { owners: ["lips"], region: "head" },
  lids: { owners: ["eyelid.left", "eyelid.right"], region: "head" },
  ear: { owners: ["auricle.left", "auricle.right"], region: "ear" },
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
  arm: { owners: ["arm.left", "arm.right"], region: "arm" },
  thumb: finger("thumb"),
  index: finger("index"),
  middle: finger("middle"),
  ring: finger("ring"),
  pinky: finger("pinky"),
  leg: { owners: ["leg.left", "leg.right"], region: "leg" },
  foot: { owners: ["leg.left.foot", "leg.right.foot"], region: "foot" },
  bigtoe: toe(1),
  indextoe: toe(2),
  middletoe: toe(3),
  ringtoe: toe(4),
  littletoe: toe(5),
};
