import type { IJoint } from "./IJoint";

export const SHOULDER: IJoint = {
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
