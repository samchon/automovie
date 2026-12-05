import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The Achilles tendon as a relief window in its own frame: its own centre on the
 * shank (0.85 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * A narrow ridge on the posterior midline above the heel (map.md, 7.2); its extent is the tendon's, about 120 mm long and 15 mm broad.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_ACHILLES_TENDON: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.achillesTendon",
  segment: "shank",
  share: 0.85,
  angle: 3.1416,
  halfStation: 1.8,
  halfAngle: 0.25,
  height: 0.05,
  axis: [-1, 0, 0],
};
