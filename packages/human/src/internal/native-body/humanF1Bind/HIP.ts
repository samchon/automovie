import type { IJoint } from "./IJoint";

/** The arms' chains, the stored side's and the twin's, as rivals of the legs. */
const ARMS: string[][] = [
  ["upperarm", "lowerarm", "hand", "middle1"],
  ["upperarm'", "lowerarm'", "hand'", "middle1'"],
];

/** Every owner but the head's. */
const BODY: RegExp =
  /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/;

export const HIP: IJoint = {
  name: "femur",
  chain: ["thigh", "calf", "foot", "footBall"],
  rivals: [["axisFloor", "axisCrown"], ["thigh'", "calf'", "foot'"], ...ARMS],
  owners: BODY,
  contest: { at: -0.38, half: 1.77 },
  along: { at: 0.15, half: 2.66 },
};
