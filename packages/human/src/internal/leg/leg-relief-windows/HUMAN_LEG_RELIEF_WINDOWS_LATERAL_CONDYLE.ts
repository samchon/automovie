import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The lateral femoral condyle as a relief window in its own frame: its own centre on the
 * shank (0 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The lateral epicondyle; the joint centre stands at the epicondyles (docs/anatomy/skeleton.md).
 */
export const HUMAN_LEG_RELIEF_WINDOWS_LATERAL_CONDYLE: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.lateralCondyle",
  segment: "shank",
  share: 0,
  angle: 1.5708,
  halfStation: 0.6,
  halfAngle: 0.5,
  height: 0.04,
  axis: [0, 0, 1],
};
