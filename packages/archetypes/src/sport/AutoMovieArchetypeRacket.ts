import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { RACKET_BABOLAT_SOURCE } from "../internal/racquet-geometry/RACKET_BABOLAT_SOURCE";
import { RACKET_BUTTERFLY_SOURCE } from "../internal/racquet-geometry/RACKET_BUTTERFLY_SOURCE";
import { RACKET_BWF_SOURCE } from "../internal/racquet-geometry/RACKET_BWF_SOURCE";
import { RACKET_FIP_SOURCE } from "../internal/racquet-geometry/RACKET_FIP_SOURCE";
import { RACKET_HEAD_SOURCE } from "../internal/racquet-geometry/RACKET_HEAD_SOURCE";
import { RACKET_ITF_SOURCE } from "../internal/racquet-geometry/RACKET_ITF_SOURCE";
import { RACKET_WSF_SOURCE } from "../internal/racquet-geometry/RACKET_WSF_SOURCE";

import { createRacketArchetype } from "../internal/racquet-geometry/createRacketArchetype";
import { MAKER_UNREAD_SOURCE } from "../internal/sport-implements/MAKER_UNREAD_SOURCE";

/** Canonical producer and authoring contract for Racket. */
export namespace AutoMovieArchetypeRacket {
  /**
   * The kinds of racket, by sport: `tennis`, `badminton`, `squash`,
   * `tableTennis` (a paddle) and `padel`.
   */
  export type Kind =
    | "tennis"
    | "badminton"
    | "squash"
    | "tableTennis"
    | "padel";
  /**
   * The affordance ids:
   *
   * - `grip`: the handle, taken from `-Z`, its length along the racket.
   * - `face`: the hitting face toward `+Z`, as wide and as long as the head, its
   *   `+X` across the head.
   * - `sweetSpot`: the head's centre on the racket's axis, its `+Y` along the
   *   racket.
   */
  export type Affordance = "grip" | "face" | "sweetSpot";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the butt to the head's top.
   * - `headWidth`, `headLength`: the head across and along.
   * - `handleLength`: the handle from the butt.
   * - `gripDiameter`: the handle's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headWidth"
    | "headLength"
    | "handleLength"
    | "gripDiameter"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which racket. */
    kind: Kind;

    /** The model's id, unique in a scene; `racket` when absent. */
    id?: string;
  }

  /**
   * A tennis, badminton, squash or padel racket, or a table tennis bat.
   *
   * It stands along `+Y` from the butt of its handle at the origin to the top
   * of its head, the strung face toward `+Z`. `grip` is the handle a hand
   * closes on, `face` the strung surface that meets the ball, its `+Y` out of
   * the strings, and `sweetSpot` the head's centre on the racket's axis, its
   * `+Y` running along the racket toward the head's top: a swing carries
   * `sweetSpot` through the ball as its working point (`tip`) with `face`
   * leading as its edge (`edge`).
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeRacket.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeRacket.Affordance,
    AutoMovieArchetypeRacket.Dimension
  > {
    return createRacketArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "tennis",
    "badminton",
    "squash",
    "tableTennis",
    "padel",
  ];

  /** The readable name of each kind. */
  export const NAMES: Readonly<Record<Kind, string>> = {
    tennis: "tennis racket",
    badminton: "badminton racket",
    squash: "squash racket",
    tableTennis: "table tennis bat",
    padel: "padel racket",
  };

  /**
   * Head thickness in metres. Padel uses the FIP overall limit. Other values
   * are provisional.
   */
  export const THICKNESS: Readonly<Record<Kind, number>> = {
    tennis: 0.024,
    badminton: 0.008,
    squash: 0.02,
    tableTennis: 0.012,
    padel: 0.038,
  };

  /** Facets around the provisional padel head outline. */
  export const PADEL_RIM_SEGMENTS: number = 20;

  /** Flat head colour by kind in sRGB. */
  export const HEAD_COLORS: Readonly<Record<Kind, string>> = {
    tennis: "#c9ccd1",
    badminton: "#c9ccd1",
    squash: "#c9ccd1",
    tableTennis: "#b22222",
    padel: "#383f4e",
  };

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    headWidth: "m",
    headLength: "m",
    handleLength: "m",
    gripDiameter: "m",
    mass: "kg",
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    tennis: {
      length: AutoMovieArchetypeBand.metres(
        0.685,
        0.737,
        `${RACKET_BABOLAT_SOURCE}, to ${RACKET_ITF_SOURCE}: at most 73.7 cm long`,
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.247,
        0.292,
        `${RACKET_ITF_SOURCE}: the hitting surface at most 29.2 cm wide; the narrower end is the ${RACKET_BABOLAT_SOURCE} head read as an ellipse of the rule's proportions`,
      ),
      headLength: AutoMovieArchetypeBand.metres(
        0.333,
        0.394,
        `${RACKET_ITF_SOURCE}: the hitting surface at most 39.4 cm long; the shorter end is the ${RACKET_BABOLAT_SOURCE} head read as an ellipse of the rule's proportions`,
      ),
      handleLength: AutoMovieArchetypeBand.metres(
        0.17,
        0.2,
        MAKER_UNREAD_SOURCE,
        true,
      ),
      gripDiameter: AutoMovieArchetypeBand.metres(
        (4 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        (4.5 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        "grip sizes 4 to 4 1/2 in round, Babolat Pure Drive Lite (https://tennisracquets.com/products/babolat-pure-drive-lite-tennis-racquet), as a diameter",
      ),
      mass: AutoMovieArchetypeBand.of("kg", 0.293, 0.307, RACKET_BABOLAT_SOURCE),
    },
    badminton: {
      length: AutoMovieArchetypeBand.metres(
        0.673,
        0.677,
        "Yonex Astrox 10DG, 675 mm +/- 2 (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html), inside the BWF Law 4.1's 680 mm",
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.23,
        0.23,
        `${RACKET_BWF_SOURCE}: the frame at most 230 mm wide, the limit the model takes`,
      ),
      headLength: AutoMovieArchetypeBand.metres(
        0.28,
        0.28,
        `${RACKET_BWF_SOURCE}: the strung area at most 280 mm long, the limit the model takes`,
      ),
      handleLength: AutoMovieArchetypeBand.metres(
        0.19,
        0.21,
        MAKER_UNREAD_SOURCE,
        true,
      ),
      gripDiameter: AutoMovieArchetypeBand.metres(
        0.08 / Math.PI,
        0.084 / Math.PI,
        "a Yonex G5 grip, 80 to 84 mm round (https://www.badmintonbay.com/yonex-astrox-10dg-navy-turquoise-4ug5-badminton-racket.html), as a diameter",
      ),
      mass: AutoMovieArchetypeBand.of("kg", 0.08, 0.0899, "Yonex weight grades 4U, 80 to 84.9 g, and 3U, 85 to 89.9 g (https://centralsports.co.uk/products/yonex-astrox-100-tour-kurenai)"),
    },
    squash: {
      length: AutoMovieArchetypeBand.metres(
        0.67,
        0.686,
        RACKET_WSF_SOURCE,
        true,
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.19,
        0.215,
        RACKET_WSF_SOURCE,
        true,
      ),
      headLength: AutoMovieArchetypeBand.metres(
        0.25,
        0.28,
        MAKER_UNREAD_SOURCE,
        true,
      ),
      handleLength: AutoMovieArchetypeBand.metres(
        0.18,
        0.2,
        MAKER_UNREAD_SOURCE,
        true,
      ),
      gripDiameter: AutoMovieArchetypeBand.metres(
        0.03,
        0.034,
        MAKER_UNREAD_SOURCE,
        true,
      ),
      mass: AutoMovieArchetypeBand.of("kg", 0.11, 0.255, RACKET_WSF_SOURCE, true),
    },
    tableTennis: {
      length: AutoMovieArchetypeBand.metres(
        0.257,
        0.257,
        `${RACKET_BUTTERFLY_SOURCE}: the blade's 157 mm and the handle's 100 mm`,
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.15,
        0.15,
        RACKET_BUTTERFLY_SOURCE,
      ),
      headLength: AutoMovieArchetypeBand.metres(
        0.157,
        0.157,
        RACKET_BUTTERFLY_SOURCE,
      ),
      handleLength: AutoMovieArchetypeBand.metres(
        0.1,
        0.1,
        RACKET_BUTTERFLY_SOURCE,
      ),
      gripDiameter: AutoMovieArchetypeBand.metres(
        0.022,
        0.024,
        RACKET_BUTTERFLY_SOURCE,
      ),
      mass: AutoMovieArchetypeBand.of("kg", 0.15, 0.2, `${RACKET_BUTTERFLY_SOURCE} for the blade alone; the two rubbers' mass ${MAKER_UNREAD_SOURCE}`, true),
    },
    padel: {
      length: AutoMovieArchetypeBand.metres(
        0.455,
        0.455,
        `${RACKET_FIP_SOURCE}: maximum racket length 455 mm`,
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.205,
        0.23,
        `${RACKET_FIP_SOURCE}: provisional head width within the overall limit`,
        true,
      ),
      headLength: AutoMovieArchetypeBand.metres(
        0.255,
        0.28,
        "provisional head length for the round paddle profile",
        true,
      ),
      handleLength: AutoMovieArchetypeBand.metres(
        0.12,
        0.145,
        `${RACKET_FIP_SOURCE}: provisional handle length within the limit`,
        true,
      ),
      gripDiameter: AutoMovieArchetypeBand.metres(
        0.03,
        0.034,
        "provisional adult grip diameter",
        true,
      ),
      mass: AutoMovieArchetypeBand.of("kg", 0.36, 0.36, RACKET_HEAD_SOURCE),
    },
  };
}
