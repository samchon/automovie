import type { IAutoMovieHumanTrunkColumn, IAutoMovieHumanTrunkFeatures, IAutoMovieLoftContract, IAutoMovieLoftRelief } from "@automovie/interface";

import { breasts } from "./breasts";
import { buttocks } from "./buttocks";
import { scapulae } from "./scapulae";
import { midline } from "./midline";
import { guarded } from "./guarded";

export function all(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
): IAutoMovieLoftRelief[] {
  return [
    ...guarded(
      "trunk.breast",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => breasts(col, sites),
    ),
    ...guarded(
      "trunk.scapula",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => scapulae(col, sites),
    ),
    ...guarded(
      "trunk.buttock",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => buttocks(col, sites),
    ),
    ...midline(col, sites, diagnostics),
  ];
}

/*
 * Construction level of an additive piece (`construction-levels.md`, Levels).
 */
const ADDITIVE: number = 3;
