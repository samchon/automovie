import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IBeerTapTower } from "./IBeerTapTower";

/**
 * The tower's sizes, metres, from Perlick's air-cooled tee tower EA2110 sheet:
 * `height`, the counter to the top of the head, 12 15/16 in; `column`, 4 5/8 in
 * across; `base`, 6 in across; `head`, the tee head's depth, 6 7/16 in; and
 * `spacing`, the faucets' centres 5-1/2 in apart on a two-faucet tower
 * (https://api.perlick.com/Data/PDFFiles//EA2110-6Bfba2768c662b1c0d5b52433686318804b7918c83_Z2459_Air_Cooled_Tee_Towers_Spec_Rev_07_12_24.pdf).
 */
export const BEER_TAP_TOWER: Readonly<IBeerTapTower> = {
  height: (12 + 15 / 16) * AutoMovieArchetypeUnits.INCH,
  column: (4 + 5 / 8) * AutoMovieArchetypeUnits.INCH,
  base: 6 * AutoMovieArchetypeUnits.INCH,
  head: (6 + 7 / 16) * AutoMovieArchetypeUnits.INCH,
  spacing: 5.5 * AutoMovieArchetypeUnits.INCH,
};
