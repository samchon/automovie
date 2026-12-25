import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MILLIMETRE: number = AutoMovieArchetypeUnits.MILLIMETRE;

/** The two-faucet tower, read. */
const TOWER: IAutoMovieModelSource = {
  type: "web",
  title: "Perlick, Air Cooled Tee Towers specification Z2459, EA2110",
  address: "https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf",
};

/** The standard faucet, read. */
const FAUCET: IAutoMovieModelSource = {
  type: "web",
  title: "Micro Matic, 4933 standard faucet drawing",
  address: "https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf",
};

/** The published tower with the published faucets. */
export const BEER_TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Published, IAutoMovieModelValue>
> = {
  height: AutoMovieArchetypeBand.value(
    "m",
    (12 + 15 / 16) * INCH,
    TOWER,
  ),
  columnDiameter: AutoMovieArchetypeBand.value(
    "m",
    (4 + 5 / 8) * INCH,
    TOWER,
  ),
  baseDiameter: AutoMovieArchetypeBand.value("m", 6 * INCH, TOWER),
  headDiameter: AutoMovieArchetypeBand.value(
    "m",
    (6 + 7 / 16) * INCH,
    TOWER,
  ),
  spacing: AutoMovieArchetypeBand.value("m", 5.5 * INCH, TOWER),
  faucetLength: AutoMovieArchetypeBand.value(
    "m",
    62.67 * MILLIMETRE,
    FAUCET,
  ),
  faucetOut: AutoMovieArchetypeBand.value(
    "m",
    44.03 * MILLIMETRE,
    FAUCET,
  ),
  faucetDrop: AutoMovieArchetypeBand.value(
    "m",
    42.15 * MILLIMETRE,
    FAUCET,
  ),
  studRise: AutoMovieArchetypeBand.value(
    "m",
    97.64 * MILLIMETRE,
    FAUCET,
  ),
};
