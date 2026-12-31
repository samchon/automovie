import type { IPaddleBladeOutline } from "./IPaddleBladeOutline";

export const SHARED_PADDLE_BLADE: Readonly<IPaddleBladeOutline> = {
  root: 0.75,
  shoulder: { along: 0.31, half: 0.5, rise: 1 },
  round: { along: 0.84, half: 0.47, rise: 0.82 },
  tip: { half: 0.33, rise: 0.18 },
};
