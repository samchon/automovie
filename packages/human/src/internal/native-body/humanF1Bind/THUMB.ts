import type { IJoint } from "./IJoint";

export const THUMB: IJoint = {
  name: "thumb.metacarpal",
  chain: ["thumb1", "thumb2", "thumb3", "thumbEnd"],
  rivals: [
    ["hand", "middle1"],
    ["lowerarm", "hand"],
    ...["index", "middle", "ring", "pinky"].map((f: string): string[] => [
      f + "1",
      f + "2",
      f + "3",
      f + "End",
    ]),
  ],
  owners:
    /^(hand|finger\.\w+|root\.finger\.\w+|wrist\.arm)(\.mirror)?$/,
  contest: { at: -0.94, half: 1.31 },
  along: { at: -1.68, half: 2.78 },
};
