import type { IKayakPaddleBuild } from "./IKayakPaddleBuild";

export const KAYAK_PADDLE_BUILD: Readonly<IKayakPaddleBuild> = {
  blade: {
    root: 0.75,
    shoulder: { along: 0.31, half: 0.5, rise: 1 },
    round: { along: 0.84, half: 0.47, rise: 0.82 },
    tip: { half: 0.33, rise: 0.18 },
  },
  ferrule: 1.16,
};
