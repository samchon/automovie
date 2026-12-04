import type { IJoint } from "./IJoint";

/** The leg's own skin below the trunk: the leg, the toes and their blends. */
const FOOT: RegExp =
  /^(leg|toe\.\w+|root\.toe\.\w+)(\.mirror)?$/;

export const ANKLE: IJoint = {
  name: "foot",
  chain: ["foot", "footBall", "footEnd"],
  rivals: [["thigh", "calf", "foot"]],
  owners: FOOT,
  contest: { at: -1.16, half: 1.91 },
  along: { at: -1.42, half: 0.72 },
};
