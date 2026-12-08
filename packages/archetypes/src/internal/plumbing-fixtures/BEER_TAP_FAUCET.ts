import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IBeerTapFaucet } from "./IBeerTapFaucet";

/**
 * A faucet's sizes, metres, from Micro Matic's 4933 standard faucet drawing:
 * `length`, 62.67 mm from the shank's face; `spout`, the spout 44.03 mm out
 * from the shank's face; `drop`, the spout's tip 42.15 mm under the shank's
 * centre; and `stud`, the lever stud's top 97.64 mm over the spout's tip
 * (https://res.katom.com/products/711/711-4933BR/711-4933BR.pdf).
 */
export const BEER_TAP_FAUCET: Readonly<IBeerTapFaucet> = {
  length: 62.67 * AutoMovieArchetypeUnits.MILLIMETRE,
  spout: 44.03 * AutoMovieArchetypeUnits.MILLIMETRE,
  drop: 42.15 * AutoMovieArchetypeUnits.MILLIMETRE,
  stud: 97.64 * AutoMovieArchetypeUnits.MILLIMETRE,
};
