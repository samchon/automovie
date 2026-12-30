import { pchipSecant } from "./pchipSecant";

/** Convert finite ordered stations to the segment secants. */
export function readPchipSecants(
  widths: readonly number[],
  values: readonly number[],
): number[] {
  const secants: number[] = new Array<number>(widths.length);
  if (widths.length === 0) return secants;
  let previous: number = values[0]!;
  for (let i: number = 0; i < widths.length; ++i) {
    const next: number = values[i + 1]!;
    secants[i] = pchipSecant(previous, next, widths[i]!);
    previous = next;
  }
  return secants;
}
