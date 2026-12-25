import type { IPaddleBlade } from "./IPaddleBlade";

/** The outline of a touring blade. The sizes are estimates that an author can state over. */
export const PADDLE_BLADE: Readonly<IPaddleBlade> = {
  root: 0.75,
  shoulder: { along: 0.31, half: 0.5, rise: 1 },
  round: { along: 0.84, half: 0.47, rise: 0.82 },
  tip: { half: 0.33, rise: 0.18 },
};
