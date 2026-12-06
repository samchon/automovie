import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

/**
 * The hollow behind the knee as a relief window in its own frame: its own centre on the
 * thigh (0.962 of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The popliteal fossa spans from about 40 mm above to 20 mm under the joint line, centred 15 mm above it; the hollow is the skin moved forward, into the leg, between the hamstring tendons.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_POPLITEAL_FOSSA: IAutoMovieHumanLegReliefWindow.IWindow = {
  name: "leg.poplitealFossa",
  segment: "thigh",
  share: 0.962,
  angle: 3.1416,
  halfStation: 0.7,
  halfAngle: 0.45,
  height: 0.05,
  axis: [1, 0, 0],
};
