import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SCENIC_PARADE_BANNER_SCENIC } from "./SCENIC_PARADE_BANNER_SCENIC";
import type { ScenicParadeBannerDimension } from "./ScenicParadeBannerDimension";

/**
 * Independent set dimensions keep the panel above an exposed grip on each pole.
 */
export const SCENIC_PARADE_BANNER_BANDS: Readonly<Record<ScenicParadeBannerDimension, IAutoMovieArchetypeBand>> = {
  width: AutoMovieArchetypeBand.metres(
    1.2,
    2.2,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
  panelHeight: AutoMovieArchetypeBand.metres(
    0.35,
    0.7,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
  depth: AutoMovieArchetypeBand.metres(
    0.008,
    0.02,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
  poleHeight: AutoMovieArchetypeBand.metres(
    1.1,
    1.6,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
  poleDiameter: AutoMovieArchetypeBand.metres(
    0.026,
    0.048,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.6,
    1.8,
    SCENIC_PARADE_BANNER_SCENIC,
    true,
  ),
};
