import type { caneWalk } from "./caneWalk";

/** How the walk behind a long cane goes. No source gives these numbers; they are authored choices. */
export const CANE_WALK_STYLE: caneWalk.IStyle = {
  marginMetres: 0.1,
  arcMetres: 0.03,
  support: 0.2,
  stance: 0.8,
  lift: 0.02,
  index: [15, 10, 5],
  slant: 85,
};
