import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The soleus' distal bulge either side of the Achilles tendon as a relief window in its own frame: its own centre on the
 * shank (0.55 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The soleus shows distal to the gastrocnemius' bellies (Gray 1918); it pushes straight back.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_SOLEUS_BELLY: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.soleusBelly",
  segment: "shank",
  share: 0.55,
  angle: 3.1416,
  halfStation: 1,
  halfAngle: 0.9,
  height: 0.03,
  axis: [-1, 0, 0],
};
