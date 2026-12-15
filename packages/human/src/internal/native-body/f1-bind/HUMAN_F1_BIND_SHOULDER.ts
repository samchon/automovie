import type { AutoMovieHumanF1Bind } from "../../../generation/f1/AutoMovieHumanF1Bind";

/**
 * The glenohumeral joint: the arm's chain against the trunk's axis and both
 * legs, over every owner but the head's. Fit to MPFB2 within 0.081 over 415
 * vertices.
 */
export const HUMAN_F1_BIND_SHOULDER: AutoMovieHumanF1Bind.IJoint = {
  name: "humerus",
  chain: ["upperarm", "lowerarm", "hand", "middle1"],
  rivals: [
    ["axisFloor", "axisCrown"],
    ["thigh", "calf", "foot"],
    ["thigh'", "calf'", "foot'"],
  ],
  owners:
    /^(?!(head|nose|auricle|nostril|cut\.nostril|band\.(nose|auricle)))/,
  contest: { at: 0.77, half: 2.73 },
  along: { at: -2.1, half: 6.67 },
};
