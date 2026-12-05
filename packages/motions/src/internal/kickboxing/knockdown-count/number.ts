import { TEN as KNOCKDOWN_COUNT_TEN } from "./TEN";

/**
 * The second a number lands.
 * Parameter start: Film second the count starts (the standing fighter in the
 * corner).
 * Parameter number: A whole number from one to ten.
 * Returns: Film seconds.
 * When the number is not one to ten.
 */
export function number(start: number, number: number): number {
  if (number < 1 || number > KNOCKDOWN_COUNT_TEN)
    throw new Error(`A count number is one to ten: ${number}`);
  return start + number;
}
