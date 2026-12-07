import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The crease under the buttock as a relief window in its own frame: its own centre at the thigh's root, the leg's first own row under
 * the crotch ring (where the trunk's ring has handed the skin over), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The buttock window of the trunk starts at the crotch ring with height, slope and curvature zero, so the fold is the ring's own posterior arc; this window continues it a short way down as a shallow hollow, the skin moved forward.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_INFRAGLUTEAL_FOLD: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.infraglutealFold",
  segment: "thigh",
  share: 0.2,
  angle: 3.4907,
  halfStation: 0.4,
  halfAngle: 0.5,
  height: 0.03,
  axis: [1, 0, 0],
  anchor: "crotch",
};
