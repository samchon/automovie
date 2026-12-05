import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { WornPropDrawData } from "./WornPropDrawData";

import type { WornPropDrawKind } from "./WornPropDrawKind";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";

/**
 * Ranges for the watch case and strap, hat brim and crown, spectacle frame
 * and temples, and helmet shell. Each kind also records its mass.
 */
export const WORN_PROP_DRAW_BANDS: Readonly<
  Record<WornPropDrawKind, Readonly<Record<WornPropDrawDimension, IAutoMovieArchetypeBand>>>
> = {
  watch: {
    width: AutoMovieArchetypeBand.metres(
      0.0352,
      0.0382,
      WornPropDrawData.CASIO,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.2,
      0.24,
      `the strap's length: ${WornPropDrawData.UNREAD}`,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.0085,
      0.0085,
      WornPropDrawData.CASIO,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.021,
      0.021,
      WornPropDrawData.CASIO,
    ),
  },
  hat: {
    width: AutoMovieArchetypeBand.metres(
      (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
        2 * 2 * AutoMovieArchetypeUnits.INCH,
      (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
        2 * 4.125 * AutoMovieArchetypeUnits.INCH,
      `${WornPropDrawData.STETSON}: a head's round as a circle's across and a brim on either side`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      `${WornPropDrawData.STETSON}: the head's round as a circle's across`,
    ),
    height: AutoMovieArchetypeBand.metres(
      3.75 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      WornPropDrawData.STETSON,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.08,
      0.2,
      `the hat's weight: ${WornPropDrawData.UNREAD}`,
      true,
    ),
  },
  spectacles: {
    width: AutoMovieArchetypeBand.metres(
      0.122,
      0.122,
      `${WornPropDrawData.RAYBAN}: two lenses and the bridge; the rims' width outside them ${WornPropDrawData.UNREAD}`,
    ),
    depth: AutoMovieArchetypeBand.metres(0.15, 0.15, WornPropDrawData.RAYBAN),
    height: AutoMovieArchetypeBand.metres(
      0.041,
      0.041,
      WornPropDrawData.RAYBAN,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.02,
      0.04,
      `the frame's weight: ${WornPropDrawData.UNREAD}`,
      true,
    ),
  },
  helmet: {
    width: AutoMovieArchetypeBand.metres(
      0.2,
      0.22,
      WornPropDrawData.HELMET,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.26,
      0.28,
      WornPropDrawData.HELMET,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.14,
      0.16,
      WornPropDrawData.HELMET,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.22,
      0.3,
      WornPropDrawData.HELMET,
      true,
    ),
  },
};
