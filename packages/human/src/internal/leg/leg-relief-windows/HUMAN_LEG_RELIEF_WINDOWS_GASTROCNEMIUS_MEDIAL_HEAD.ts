import type { IAutoMovieHumanLegReliefWindow } from "@automovie/interface";

import { HUMAN_LEG_GIRTH_CALF_SITE } from "../leg-girth/HUMAN_LEG_GIRTH_CALF_SITE";

/**
 * The medial head of the gastrocnemius as a relief window in its own frame: its own centre on the
 * shank (at the calf tape's site, the calf's maximum), its own section angle, extents and
 * displacement axis, with a net whose three outer rings are zero, so its
 * height, slope and curvature vanish at the edge (rule J7).
 *
 * The medial head is the lower and larger (map.md, 7.2); the belly runs about 170 mm, so a half extent of 1.6 radii, centred on the calf tape's site, where the girth law makes the calf's maximum; it pushes out along its own axis, backward and medial.
 */
export const HUMAN_LEG_RELIEF_WINDOWS_GASTROCNEMIUS_MEDIAL_HEAD: IAutoMovieHumanLegReliefWindow.IWindow =
  {
    name: "leg.gastrocnemiusMedialHead",
    segment: "shank",
    share: HUMAN_LEG_GIRTH_CALF_SITE,
    angle: 4.2761,
    halfStation: 1.6,
    halfAngle: 0.6,
    height: 0.08,
    axis: [-0.4226, 0, -0.9063],
  };
