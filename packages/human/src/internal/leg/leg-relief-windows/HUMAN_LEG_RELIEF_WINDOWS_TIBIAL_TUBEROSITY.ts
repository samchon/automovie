import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The tibial tuberosity as a relief window in its own frame: its own centre on the
 * shank (0.14 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * Tibiale stands 11.2 to 20.2 mm under mid-patella (ANSUR II); the tuberosity is a small forward prominence about 60 mm under the knee centre.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_TIBIAL_TUBEROSITY: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.tibialTuberosity",
  segment: "shank",
  share: 0.14,
  angle: 0,
  halfStation: 0.3,
  halfAngle: 0.25,
  height: 0.04,
  axis: [1, 0, 0],
};
