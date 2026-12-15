import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeScenicStandard } from "../../props/equipment/AutoMovieArchetypeScenicStandard";
import { SCENIC_STANDARD_SCENIC_SOURCE } from "../stage-prop-geometry/SCENIC_STANDARD_SCENIC_SOURCE";

/** Set dimensions sized for a hand-carried silhouette with an exposed shaft. */
export const SCENIC_STANDARD_BANDS: Readonly<
  Record<AutoMovieArchetypeScenicStandard.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    1.2,
    2.1,
    SCENIC_STANDARD_SCENIC_SOURCE,
    true,
  ),
  shaftDiameter: AutoMovieArchetypeBand.metres(
    0.026,
    0.048,
    SCENIC_STANDARD_SCENIC_SOURCE,
    true,
  ),
  headSpan: AutoMovieArchetypeBand.metres(
    0.3,
    0.7,
    SCENIC_STANDARD_SCENIC_SOURCE,
    true,
  ),
  faceDepth: AutoMovieArchetypeBand.metres(
    0.008,
    0.028,
    SCENIC_STANDARD_SCENIC_SOURCE,
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.3,
    1.5,
    SCENIC_STANDARD_SCENIC_SOURCE,
    true,
  ),
};
