import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const MILLIMETRE: number = AutoMovieArchetypeUnits.MILLIMETRE;

/** The two-faucet tower, read. */
const TOWER: string =
  "Perlick, Air Cooled Tee Towers specification Z2459, EA2110 (https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf)";

/** The standard faucet, read. */
const FAUCET: string =
  "Micro Matic, 4933 standard faucet drawing (https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf)";

/** The published tower with the published faucets. */
export const BEER_TAP_BANDS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Published, IAutoMovieModelBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    (12 + 15 / 16) * INCH,
    (12 + 15 / 16) * INCH,
    TOWER,
  ),
  columnDiameter: AutoMovieArchetypeBand.metres(
    (4 + 5 / 8) * INCH,
    (4 + 5 / 8) * INCH,
    TOWER,
  ),
  baseDiameter: AutoMovieArchetypeBand.metres(6 * INCH, 6 * INCH, TOWER),
  headDiameter: AutoMovieArchetypeBand.metres(
    (6 + 7 / 16) * INCH,
    (6 + 7 / 16) * INCH,
    TOWER,
  ),
  spacing: AutoMovieArchetypeBand.metres(5.5 * INCH, 5.5 * INCH, TOWER),
  faucetLength: AutoMovieArchetypeBand.metres(
    62.67 * MILLIMETRE,
    62.67 * MILLIMETRE,
    FAUCET,
  ),
  faucetOut: AutoMovieArchetypeBand.metres(
    44.03 * MILLIMETRE,
    44.03 * MILLIMETRE,
    FAUCET,
  ),
  faucetDrop: AutoMovieArchetypeBand.metres(
    42.15 * MILLIMETRE,
    42.15 * MILLIMETRE,
    FAUCET,
  ),
  studRise: AutoMovieArchetypeBand.metres(
    97.64 * MILLIMETRE,
    97.64 * MILLIMETRE,
    FAUCET,
  ),
};
