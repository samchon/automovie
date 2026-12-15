import type { AutoMovieArchetypeSwitch } from "../../architecture/structure/AutoMovieArchetypeSwitch";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { SWITCH_TRAVEL } from "./SWITCH_TRAVEL";

/** The band of each free dimension, by kind. */
export const SWITCH_BANDS: Readonly<
  Record<AutoMovieArchetypeSwitch.Kind, Readonly<Record<AutoMovieArchetypeSwitch.Dimension, IAutoMovieArchetypeBand>>>
> = {
  rocker: {
    height: AutoMovieArchetypeBand.metres(
      1.065,
      ADA_RANGES.reach.high,
      `${ADA_RANGES.reach.source}; the upper part of the range, where switches are mounted`,
      true,
    ),
    size: AutoMovieArchetypeBand.metres(
      0.103,
      0.107,
      "Leviton Decora rocker face, retailer listings seen only in search results",
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.036,
      0.045,
      "Leviton Decora rocker face, retailer listings seen only in search results",
      true,
    ),
    travel: AutoMovieArchetypeBand.metres(0.002, 0.004, SWITCH_TRAVEL, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.1,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  button: {
    height: AutoMovieArchetypeBand.metres(
      ADA_RANGES.reach.low,
      ADA_RANGES.reach.high,
      `2010 ADA Standards 407.2.1.1, call buttons within the reach ranges of 308 (https://www.access-board.gov/ada/chapter/ch04/); ${ADA_RANGES.reach.source}`,
    ),
    size: AutoMovieArchetypeBand.metres(
      0.019,
      0.03,
      "2010 ADA Standards 407.2.1.2, call buttons at least 3/4 in (19 mm) across (https://www.access-board.gov/ada/chapter/ch04/); the upper end is an estimate",
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.019,
      0.03,
      "2010 ADA Standards 407.2.1.2, as for the size",
      true,
    ),
    travel: AutoMovieArchetypeBand.metres(0.001, 0.003, SWITCH_TRAVEL, true),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.1,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
