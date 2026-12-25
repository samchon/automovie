import type { IComfortPart } from "./IComfortPart";

/** What a value of one coordinate costs by its comfort, and how that changes with the value. */
export function costOfValue(
  parts: readonly IComfortPart[],
  value: number,
): { readonly cost: number; readonly slope: number } {
  const { origin, value: begin, slope, bend }: IComfortPart = parts.find(
    ({ most }) => value <= most,
  )!;
  const x: number = value - origin;
  return { cost: begin + (slope + bend * x) * x, slope: slope + 2 * bend * x };
}
