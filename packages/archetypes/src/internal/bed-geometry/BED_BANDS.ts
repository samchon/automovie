import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { noted } from "../authored-measures/noted";
import { BED_CRIB } from "./BED_CRIB";
import { BED_CRIB_TOP } from "./BED_CRIB_TOP";
import { BED_GOBED } from "./BED_GOBED";
import { BED_HEIGHT } from "./BED_HEIGHT";
import { BED_MYDAL } from "./BED_MYDAL";
import { BED_PRIME } from "./BED_PRIME";
import { BED_SIDERAIL } from "./BED_SIDERAIL";
import { BED_SIZES } from "./BED_SIZES";
import type { IBedInputs } from "./IBedInputs";

/**
 * The band of each published free dimension of a bed, by kind. A size no
 * source gives is the author's to state and has no band.
 */
export const BED_BANDS: Readonly<
  Record<
    IBedInputs.Kind,
    Readonly<
      Partial<Record<IBedInputs.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>
    >
  >
> = {
  single: {
    width: AutoMovieArchetypeBand.value("m", 0.9, BED_SIZES),
    length: AutoMovieArchetypeBand.value("m", 1.9, BED_SIZES),
    height: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      36 * AutoMovieArchetypeUnits.INCH,
      BED_HEIGHT,
    ),
  },
  double: {
    width: AutoMovieArchetypeBand.value("m", 1.35, BED_SIZES),
    length: AutoMovieArchetypeBand.value("m", 1.9, BED_SIZES),
    height: AutoMovieArchetypeBand.metres(
      18 * AutoMovieArchetypeUnits.INCH,
      36 * AutoMovieArchetypeUnits.INCH,
      BED_HEIGHT,
    ),
  },
  mattress: {},
  hospital: {
    width: AutoMovieArchetypeBand.value(
      "m",
      0.91,
      noted(BED_GOBED, "the patient surface"),
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      2.13,
      noted(BED_GOBED, "the patient surface"),
    ),
    overallLength: AutoMovieArchetypeBand.value("m", 2.394, BED_GOBED),
    overallWidth: AutoMovieArchetypeBand.value("m", 1.016, BED_GOBED),
    litter: AutoMovieArchetypeBand.metres(
      0.368,
      0.737,
      noted(BED_GOBED, "the litter top's range"),
    ),
    rail: AutoMovieArchetypeBand.value("m", 0.22, BED_SIDERAIL),
  },
  gurney: {
    width: AutoMovieArchetypeBand.value(
      "m",
      26 * AutoMovieArchetypeUnits.INCH,
      noted(BED_PRIME, "the patient surface"),
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      75.25 * AutoMovieArchetypeUnits.INCH,
      noted(BED_PRIME, "the patient surface"),
    ),
    overallLength: AutoMovieArchetypeBand.value(
      "m",
      85 * AutoMovieArchetypeUnits.INCH,
      BED_PRIME,
    ),
    overallWidth: AutoMovieArchetypeBand.value(
      "m",
      26 * AutoMovieArchetypeUnits.INCH,
      noted(BED_PRIME, "with the siderails down"),
    ),
    litter: AutoMovieArchetypeBand.metres(
      0.527,
      0.864,
      noted(BED_PRIME, "the height range"),
    ),
    thickness: AutoMovieArchetypeBand.value("m", 0.14, BED_PRIME),
  },
  crib: {
    width: AutoMovieArchetypeBand.metres(
      (28 - 5 / 8) * AutoMovieArchetypeUnits.INCH,
      (28 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      noted(BED_CRIB, "the interior's width"),
    ),
    length: AutoMovieArchetypeBand.metres(
      (52 + 3 / 8 - 5 / 8) * AutoMovieArchetypeUnits.INCH,
      (52 + 3 / 8 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
      noted(BED_CRIB, "the interior's length"),
    ),
    rail: AutoMovieArchetypeBand.value(
      "m",
      26 * AutoMovieArchetypeUnits.INCH,
      noted(
        BED_CRIB,
        "the rail's top above the support at its lowest; the model takes the least",
      ),
    ),
    height: AutoMovieArchetypeBand.value(
      "m",
      35 * AutoMovieArchetypeUnits.INCH,
      BED_CRIB_TOP,
    ),
    thickness: AutoMovieArchetypeBand.value(
      "m",
      6 * AutoMovieArchetypeUnits.INCH,
      noted(
        BED_CRIB,
        "the mattress's greatest thickness, which the model takes",
      ),
    ),
  },
  bunk: {
    width: AutoMovieArchetypeBand.value(
      "m",
      0.9,
      noted(BED_MYDAL, "the mattress"),
    ),
    length: AutoMovieArchetypeBand.value(
      "m",
      2,
      noted(BED_MYDAL, "the mattress"),
    ),
    overallLength: AutoMovieArchetypeBand.value("m", 2.06, BED_MYDAL),
    overallWidth: AutoMovieArchetypeBand.value("m", 0.97, BED_MYDAL),
    height: AutoMovieArchetypeBand.value("m", 1.57, BED_MYDAL),
    gap: AutoMovieArchetypeBand.value("m", 0.91, BED_MYDAL),
    clearance: AutoMovieArchetypeBand.value("m", 0.2, BED_MYDAL),
  },
};
