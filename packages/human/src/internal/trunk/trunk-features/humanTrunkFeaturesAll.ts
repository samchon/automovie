import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeatures,
  IAutoMovieLoftContract,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanTrunkFeaturesBreasts } from "./humanTrunkFeaturesBreasts";
import { humanTrunkFeaturesButtocks } from "./humanTrunkFeaturesButtocks";
import { humanTrunkFeaturesGuarded } from "./humanTrunkFeaturesGuarded";
import { humanTrunkFeaturesMidline } from "./humanTrunkFeaturesMidline";
import { humanTrunkFeaturesScapulae } from "./humanTrunkFeaturesScapulae";

/**
 * Every feature of the trunk. Each is an optional piece: one that cannot
 * keep its contract is left out, the base keeps its place there, and the
 * broken contract is recorded (`construction-levels.md`, Totality and
 * diagnostics).
 *
 * @param col The column.
 * @param sites The landmark heights and tapes.
 * @param diagnostics The list a broken feature is recorded in.
 * @returns The windows: both breasts, both blades and both buttocks (unions), the notch, the umbilicus and the furrow (carves).
 */
export function humanTrunkFeaturesAll(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [],
  onBustSeat?: (z: number) => void,
): IAutoMovieLoftRelief[] {
  return [
    ...humanTrunkFeaturesGuarded(
      "trunk.breast",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => humanTrunkFeaturesBreasts(col, sites, onBustSeat),
    ),
    ...humanTrunkFeaturesGuarded(
      "trunk.scapula",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => humanTrunkFeaturesScapulae(col, sites),
    ),
    ...humanTrunkFeaturesGuarded(
      "trunk.buttock",
      ADDITIVE,
      diagnostics,
      (): IAutoMovieLoftRelief[] => humanTrunkFeaturesButtocks(col, sites),
    ),
    ...humanTrunkFeaturesMidline(col, sites, diagnostics),
  ];
}

/**
 * Construction level of an additive piece (`construction-levels.md`, Levels).
 */
const ADDITIVE: number = 3;
