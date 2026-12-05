import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

import { WORN_CASIO_SOURCE } from "./WORN_CASIO_SOURCE";
import { WORN_HELMET_SOURCE } from "./WORN_HELMET_SOURCE";
import { WORN_RAYBAN_SOURCE } from "./WORN_RAYBAN_SOURCE";
import { WORN_STETSON_SOURCE } from "./WORN_STETSON_SOURCE";
import { WORN_UNREAD_SOURCE } from "./WORN_UNREAD_SOURCE";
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
      WORN_CASIO_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.2,
      0.24,
      `the strap's length: ${WORN_UNREAD_SOURCE}`,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.0085,
      0.0085,
      WORN_CASIO_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.021,
      0.021,
      WORN_CASIO_SOURCE,
    ),
  },
  hat: {
    width: AutoMovieArchetypeBand.metres(
      (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
        2 * 2 * AutoMovieArchetypeUnits.INCH,
      (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI +
        2 * 4.125 * AutoMovieArchetypeUnits.INCH,
      `${WORN_STETSON_SOURCE}: a head's round as a circle's across and a brim on either side`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      (20.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      (22.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
      `${WORN_STETSON_SOURCE}: the head's round as a circle's across`,
    ),
    height: AutoMovieArchetypeBand.metres(
      3.75 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      WORN_STETSON_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.08,
      0.2,
      `the hat's weight: ${WORN_UNREAD_SOURCE}`,
      true,
    ),
  },
  spectacles: {
    width: AutoMovieArchetypeBand.metres(
      0.122,
      0.122,
      `${WORN_RAYBAN_SOURCE}: two lenses and the bridge; the rims' width outside them ${WORN_UNREAD_SOURCE}`,
    ),
    depth: AutoMovieArchetypeBand.metres(0.15, 0.15, WORN_RAYBAN_SOURCE),
    height: AutoMovieArchetypeBand.metres(
      0.041,
      0.041,
      WORN_RAYBAN_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.02,
      0.04,
      `the frame's weight: ${WORN_UNREAD_SOURCE}`,
      true,
    ),
  },
  helmet: {
    width: AutoMovieArchetypeBand.metres(
      0.2,
      0.22,
      WORN_HELMET_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.26,
      0.28,
      WORN_HELMET_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.14,
      0.16,
      WORN_HELMET_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.22,
      0.3,
      WORN_HELMET_SOURCE,
      true,
    ),
  },
};
