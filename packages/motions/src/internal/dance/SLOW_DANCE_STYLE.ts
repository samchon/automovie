import type { slowDance } from "./slowDance";

/** How a slow dance is danced. No source gives these numbers; they are authored choices. */
export const SLOW_DANCE_STYLE: slowDance.IStyle = {
  swing: 4,
  lift: 0.008,
  stance: { toes: 0.3, aside: 0.5 },
  sway: 0.5,
  joined: { out: 0.4, up: -0.3, ahead: 0.6 },
};
