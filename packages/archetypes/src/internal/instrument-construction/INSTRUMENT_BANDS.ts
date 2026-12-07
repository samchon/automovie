import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_ACTION_SOURCE } from "./INSTRUMENT_ACTION_SOURCE";
import { INSTRUMENT_BUGLE_SOURCE } from "./INSTRUMENT_BUGLE_SOURCE";
import { INSTRUMENT_D28_BODY_SOURCE } from "./INSTRUMENT_D28_BODY_SOURCE";
import { INSTRUMENT_D28_SOURCE } from "./INSTRUMENT_D28_SOURCE";
import { INSTRUMENT_KEYS_SOURCE } from "./INSTRUMENT_KEYS_SOURCE";
import { INSTRUMENT_KEYTOP_SOURCE } from "./INSTRUMENT_KEYTOP_SOURCE";
import { INSTRUMENT_LUTHIER_SOURCE } from "./INSTRUMENT_LUTHIER_SOURCE";
import { INSTRUMENT_SONOR_SOURCE } from "./INSTRUMENT_SONOR_SOURCE";
import { INSTRUMENT_U1_SOURCE } from "./INSTRUMENT_U1_SOURCE";
import { INSTRUMENT_VIOLIN_SOURCE } from "./INSTRUMENT_VIOLIN_SOURCE";

/**
 * The band of each free dimension of createInstrument, by kind.
 */
export const INSTRUMENT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeInstrument.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeInstrument.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  uprightPiano: {
    height: AutoMovieArchetypeBand.metres(
      1.21,
      1.21,
      INSTRUMENT_U1_SOURCE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      1.53,
      1.53,
      INSTRUMENT_U1_SOURCE,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.61,
      0.62,
      INSTRUMENT_U1_SOURCE,
      true,
    ),
    keyHeight: AutoMovieArchetypeBand.metres(
      28 * AutoMovieArchetypeUnits.INCH,
      30.5 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_KEYTOP_SOURCE,
      true,
    ),
    octave: AutoMovieArchetypeBand.metres(
      0.164,
      0.165,
      INSTRUMENT_KEYS_SOURCE,
      true,
    ),
    keyLength: AutoMovieArchetypeBand.metres(
      0.15,
      0.15,
      INSTRUMENT_KEYS_SOURCE,
      true,
    ),
    blackLength: AutoMovieArchetypeBand.metres(
      0.095,
      0.095,
      INSTRUMENT_KEYS_SOURCE,
      true,
    ),
    dip: AutoMovieArchetypeBand.metres(
      (3 / 8) * AutoMovieArchetypeUnits.INCH,
      (1 / 2) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_ACTION_SOURCE,
      true,
    ),
    blackRise: AutoMovieArchetypeBand.metres(
      (1 / 2) * AutoMovieArchetypeUnits.INCH,
      (1 / 2) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_ACTION_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      228,
      228,
      INSTRUMENT_U1_SOURCE,
      true,
    ),
  },
  guitar: {
    scale: AutoMovieArchetypeBand.metres(
      25.4 * AutoMovieArchetypeUnits.INCH,
      25.4 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    nut: AutoMovieArchetypeBand.metres(
      1.75 * AutoMovieArchetypeUnits.INCH,
      1.75 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    saddle: AutoMovieArchetypeBand.metres(
      (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH,
      (2 + 5 / 32) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_SOURCE,
    ),
    bodyLength: AutoMovieArchetypeBand.metres(
      20 * AutoMovieArchetypeUnits.INCH,
      20 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_BODY_SOURCE,
      true,
    ),
    bodyWidth: AutoMovieArchetypeBand.metres(
      (15 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      (15 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_BODY_SOURCE,
      true,
    ),
    bodyDepth: AutoMovieArchetypeBand.metres(
      (4 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      (4 + 7 / 8) * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_D28_BODY_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4 * AutoMovieArchetypeUnits.POUND + 4 * AutoMovieArchetypeUnits.OUNCE,
      4 * AutoMovieArchetypeUnits.POUND + 12 * AutoMovieArchetypeUnits.OUNCE,
      INSTRUMENT_D28_BODY_SOURCE,
      true,
    ),
  },
  violin: {
    bodyLength: AutoMovieArchetypeBand.metres(
      0.355,
      0.355,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    scale: AutoMovieArchetypeBand.metres(
      0.327,
      0.327,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    neck: AutoMovieArchetypeBand.metres(
      0.138,
      0.138,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    upperBout: AutoMovieArchetypeBand.metres(
      0.168,
      0.168,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    waist: AutoMovieArchetypeBand.metres(
      0.116,
      0.116,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    lowerBout: AutoMovieArchetypeBand.metres(
      0.206,
      0.206,
      INSTRUMENT_VIOLIN_SOURCE,
    ),
    rib: AutoMovieArchetypeBand.metres(0.03, 0.03, INSTRUMENT_LUTHIER_SOURCE),
    neckThickness: AutoMovieArchetypeBand.metres(
      0.0195,
      0.0195,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    fingerboard: AutoMovieArchetypeBand.metres(
      0.0245,
      0.0245,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    nutSpacing: AutoMovieArchetypeBand.metres(
      0.0165,
      0.0165,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeSpacing: AutoMovieArchetypeBand.metres(
      0.034,
      0.034,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    bridgeHeight: AutoMovieArchetypeBand.metres(
      0.033,
      0.033,
      INSTRUMENT_LUTHIER_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.4,
      0.5,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  sideDrum: {
    diameter: AutoMovieArchetypeBand.metres(
      14 * AutoMovieArchetypeUnits.INCH,
      14 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_SONOR_SOURCE,
    ),
    depth: AutoMovieArchetypeBand.metres(
      AutoMovieArchetypeUnits.FOOT,
      AutoMovieArchetypeUnits.FOOT,
      INSTRUMENT_SONOR_SOURCE,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4.9,
      6,
      `${INSTRUMENT_SONOR_SOURCE}; the MP 1412 without the X strainer at 4.9 kg, as a search result gives Sonor's page`,
      true,
    ),
  },
  bugle: {
    length: AutoMovieArchetypeBand.metres(
      14.5 * AutoMovieArchetypeUnits.INCH,
      15 * AutoMovieArchetypeUnits.INCH,
      INSTRUMENT_BUGLE_SOURCE,
      true,
    ),
    bell: AutoMovieArchetypeBand.metres(
      0.107,
      0.126,
      INSTRUMENT_BUGLE_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.68,
      0.68,
      INSTRUMENT_BUGLE_SOURCE,
      true,
    ),
  },
};
