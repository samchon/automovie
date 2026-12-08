import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

import { HUMAN_LEG_GIRTH_CALF_SITE } from "../leg-girth/HUMAN_LEG_GIRTH_CALF_SITE";
import { HUMAN_LEG_RELIEF_WINDOWS_LATERAL_RISE } from "./HUMAN_LEG_RELIEF_WINDOWS_LATERAL_RISE";

/**
 * The lateral head of the gastrocnemius as a relief window in its own frame: its own centre on the
 * shank (above the medial head by {@link LATERAL_RISE} of the bone), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The lateral head, higher and smaller than the medial (map.md, 7.2); it pushes out along its own axis, backward and lateral.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_GASTROCNEMIUS_LATERAL_HEAD: IAutoMovieHumanLegReliefWindow.IWindow =
  {
    name: "leg.gastrocnemiusLateralHead",
    segment: "shank",
    share: HUMAN_LEG_GIRTH_CALF_SITE - HUMAN_LEG_RELIEF_WINDOWS_LATERAL_RISE,
    angle: 2.3562,
    halfStation: 1.2,
    halfAngle: 0.5,
    height: 0.05,
    axis: [-0.7071, 0, 0.7071],
  };
