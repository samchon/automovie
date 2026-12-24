import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { BED_CRIB } from "./BED_CRIB";
import { BED_CRIB_TOP } from "./BED_CRIB_TOP";
import { BED_GOBED } from "./BED_GOBED";
import { BED_HEIGHT } from "./BED_HEIGHT";
import { BED_MYDAL } from "./BED_MYDAL";
import { BED_PRIME } from "./BED_PRIME";
import { BED_SIDERAIL } from "./BED_SIDERAIL";
import { BED_SIZES } from "./BED_SIZES";

/**
 * The band of each published free dimension of createBed, by kind. A size no
 * source gives is the author's to state and has no band.
 */
export const BED_BANDS: Readonly<
  Record<
    AutoMovieArchetypeBed.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeBed.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  single: {
    width: AutoMovieArchetypeBand.metres(0.9, 0.9, BED_SIZES),
    length: AutoMovieArchetypeBand.metres(1.9, 1.9, BED_SIZES),
    height: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      36 * AutoMovieArchetypeUnits.INCH,
      BED_HEIGHT,
    ),
  },
  double: {
    width: AutoMovieArchetypeBand.metres(1.35, 1.35, BED_SIZES),
    length: AutoMovieArchetypeBand.metres(1.9, 1.9, BED_SIZES),
    height: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      36 * AutoMovieArchetypeUnits.INCH,
      BED_HEIGHT,
    ),
  },
  mattress: {
  },
  hospital: {
    width: AutoMovieArchetypeBand.metres(
      0.91,
      0.91,
      `${BED_GOBED}: the patient surface`,
    ),
    length: AutoMovieArchetypeBand.metres(
      2.13,
      2.13,
      `${BED_GOBED}: the patient surface`,
    ),
    overallLength: AutoMovieArchetypeBand.metres(2.394, 2.394, BED_GOBED),
    overallWidth: AutoMovieArchetypeBand.metres(1.016, 1.016, BED_GOBED),
    litter: AutoMovieArchetypeBand.metres(
      0.368,
      0.737,
      `${BED_GOBED}: the litter top's range`,
    ),
    rail: AutoMovieArchetypeBand.metres(0.22, 0.22, BED_SIDERAIL),
  },
  gurney: {
    width: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      `${BED_PRIME}: the patient surface`,
    ),
    length: AutoMovieArchetypeBand.metres(
      75.25 * AutoMovieArchetypeUnits.INCH,
      75.25 * AutoMovieArchetypeUnits.INCH,
      `${BED_PRIME}: the patient surface`,
    ),
    overallLength: AutoMovieArchetypeBand.metres(
      85 * AutoMovieArchetypeUnits.INCH,
      85 * AutoMovieArchetypeUnits.INCH,
      BED_PRIME,
    ),
    overallWidth: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      `${BED_PRIME}: with the siderails down`,
    ),
    litter: AutoMovieArchetypeBand.metres(
      0.527,
      0.864,
      `${BED_PRIME}: the height range`,
    ),
    thickness: AutoMovieArchetypeBand.metres(0.14, 0.14, BED_PRIME),
  },
  crib: {
    width: AutoMovieArchetypeBand.metres(
      (28 - 5 / 8) * AutoMovieArchetypeUnits.INCH,
      (28 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      `${BED_CRIB}: the interior's width`,
    ),
    length: AutoMovieArchetypeBand.metres(
      (52 + 3 / 8 - 5 / 8) * AutoMovieArchetypeUnits.INCH,
      (52 + 3 / 8 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      `${BED_CRIB}: the interior's length`,
    ),
    rail: AutoMovieArchetypeBand.metres(
      26 * AutoMovieArchetypeUnits.INCH,
      26 * AutoMovieArchetypeUnits.INCH,
      `${BED_CRIB}: the rail's top above the support at its lowest; the model takes the least`,
    ),
    height: AutoMovieArchetypeBand.metres(
      35 * AutoMovieArchetypeUnits.INCH,
      35 * AutoMovieArchetypeUnits.INCH,
      BED_CRIB_TOP,
    ),
    thickness: AutoMovieArchetypeBand.metres(
      6 * AutoMovieArchetypeUnits.INCH,
      6 * AutoMovieArchetypeUnits.INCH,
      `${BED_CRIB}: the mattress's greatest thickness, which the model takes`,
    ),
  },
  bunk: {
    width: AutoMovieArchetypeBand.metres(0.9, 0.9, `${BED_MYDAL}: the mattress`),
    length: AutoMovieArchetypeBand.metres(2, 2, `${BED_MYDAL}: the mattress`),
    overallLength: AutoMovieArchetypeBand.metres(2.06, 2.06, BED_MYDAL),
    overallWidth: AutoMovieArchetypeBand.metres(0.97, 0.97, BED_MYDAL),
    height: AutoMovieArchetypeBand.metres(1.57, 1.57, BED_MYDAL),
    gap: AutoMovieArchetypeBand.metres(0.91, 0.91, BED_MYDAL),
    clearance: AutoMovieArchetypeBand.metres(0.2, 0.2, BED_MYDAL),
  },
};
