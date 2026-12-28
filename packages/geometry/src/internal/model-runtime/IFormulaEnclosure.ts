/** Certified outward-rounded value, derivative and domain enclosure of a coupling formula on one interval. */
export interface IFormulaEnclosure {
  /** Whether the formula is proven defined everywhere on the interval, proven undefined, or undecided. */
  readonly domain: "valid" | "undefined" | "uncertain";

  /** Lower bound on the value across the interval when `domain === "valid"`. */
  readonly lo: number;

  /** Upper bound on the value across the interval when `domain === "valid"`. */
  readonly hi: number;

  /** Lower bound on the derivative across the interval, or `-Infinity` where unbounded. */
  readonly dLo: number;

  /** Upper bound on the derivative across the interval, or `Infinity` where unbounded. */
  readonly dHi: number;

  /** Reason for an undefined domain when `domain === "undefined"`. */
  readonly reason?: string;
}
