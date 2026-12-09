/**
 * Construct the canonical nail plate and nail bed owner names for one digit.
 */
export function humanNailNames(digit: string): {
  readonly plate: string;
  readonly bed: string;
} {
  if (digit.length === 0)
    throw new Error("nail naming requires a non-empty digit name");
  return { plate: "nail." + digit, bed: "nailbed." + digit };
}
