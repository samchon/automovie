import type { AutoMovieHumanF1Bind } from "../../../generation/f1/AutoMovieHumanF1Bind";

/** The arms' chains, the stored side's and the twin's, as rivals of the legs. */
const ARMS: string[][] = [
  ["upperarm", "lowerarm", "hand", "middle1"],
  ["upperarm'", "lowerarm'", "hand'", "middle1'"],
];

/** Every owner but the head's. */
const BODY: RegExp =
  /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/;

/**
 * The hip: the leg's chain against the trunk's axis, the other leg and both
 * arms, over every owner but the head's. Fit to MPFB2 within 0.086 over 352
 * vertices. Bound before the shoulder, while the arms stand
 * clear of the thighs.
 */
export const HUMAN_F1_BIND_HIP: AutoMovieHumanF1Bind.IJoint = {
  name: "femur",
  chain: ["thigh", "calf", "foot", "footBall"],
  rivals: [["axisFloor", "axisCrown"], ["thigh'", "calf'", "foot'"], ...ARMS],
  owners: BODY,
  contest: { at: -0.38, half: 1.77 },
  along: { at: 0.15, half: 2.66 },
};
