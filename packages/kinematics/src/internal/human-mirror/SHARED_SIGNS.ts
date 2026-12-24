import type { MirrorOp } from "./MirrorOp";
import type { MirrorRow } from "./MirrorRow";

/** The fields that name a side, a limb, a bone or a place of the body in every contract. */
const SIDED: readonly string[] = [
  "side", "sides", "lead", "hand", "hands", "feet", "legs", "limb", "bone", "bones", "segments", "child", "joint",
  "region", "regions", "hanging", "toward", "crook", "pivot", "brace", "releaseArm", "planted", "free", "first", "chain",
  "driver", "touches", "rests", "restsOwn", "clings", "nearer", "support", "face", "point", "posture", "position",
  "part", "direction", "root", "upright", "surface", "land", "effectors", "mask", "yields", "channels",
];

/** How the fields change that mean the same in every part. */
export const SHARED_SIGNS: MirrorRow = {
  ...Object.fromEntries(SIDED.map((name): [string, MirrorOp] => [name, "side"])),
  roll: "negate",
  yaw: "negate",
};
