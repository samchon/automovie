import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The medial femoral condyle as a relief window in its own frame: its own centre on the
 * shank (0 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The medial epicondyle is the more prominent (Gray 1918); the joint centre stands at the epicondyles (docs/anatomy/skeleton.md).
 */
export const HUMAN_LEG_RELIEF_WINDOWS_MEDIAL_CONDYLE: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.medialCondyle",
  segment: "shank",
  share: 0,
  angle: 4.7124,
  halfStation: 0.6,
  halfAngle: 0.5,
  height: 0.05,
  axis: [0, 0, -1],
};
