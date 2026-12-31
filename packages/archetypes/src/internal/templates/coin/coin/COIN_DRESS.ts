import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ribbedForm } from "../detail-forms/ribbedForm";

/**
 * A struck coin's rim, reeded between two smooth bevels.
 *
 * @reference [United States Mint, Coin Specifications](https://www.usmint.gov/learn/coins-and-medals/circulating-coins/coin-specifications):
 *   a quarter dollar has 119 reeds.
 */
export const COIN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^rim$/,
    ribbedForm(
      119,
      [
        [0, 0],
        [0.25, 0],
        [0.45, 1],
        [0.8, 1],
      ],
      [
        [0, 0.975, 0.975],
        [0.08, 0.985, 0.985],
        [0.14, 0.985, 1],
        [0.86, 0.985, 1],
        [0.92, 0.985, 0.985],
        [1, 0.975, 0.975],
      ],
    ),
  ],
];
