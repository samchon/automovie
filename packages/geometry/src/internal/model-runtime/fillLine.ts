import { wholeAboveSteps } from "./wholeAboveSteps";

/** Subtract the union of the excluded spans, select intervals and divide each kept interval equally. */
export function fillLine(
  lineLength: number,
  alignment: "min" | "center" | "max" | undefined,
  validExcludes: (readonly [number, number])[],
  intervalMode: "only" | "except" | undefined,
  intervalSet: ReadonlySet<number> | undefined,
  most: number | undefined,
  starts: boolean = false,
): { centers: number[]; copyLengths: number[]; ends?: number[] } {
  const lineStart: number =
    alignment === "max" ? -lineLength : alignment === "center" ? -0.5 * lineLength : 0;
  const lineEnd: number = lineStart + lineLength;

  validExcludes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const remainders: (readonly [number, number])[] = [];
  let cursor: number = lineStart;
  for (const [low, high] of validExcludes) {
    if (high <= cursor) continue;
    if (low >= lineEnd) break;
    const clampedLow: number = Math.max(lineStart, low);
    if (clampedLow > cursor) remainders.push([cursor, clampedLow]);
    cursor = Math.max(cursor, Math.min(lineEnd, high));
  }
  if (lineEnd > cursor) remainders.push([cursor, lineEnd]);

  const centers: number[] = [];
  const copyLengths: number[] = [];
  const ends: number[] | undefined = starts ? [] : undefined;
  for (let r: number = 0; r < remainders.length; ++r) {
    if (
      intervalMode === "only"
        ? !intervalSet!.has(r)
        : intervalMode === "except"
          ? intervalSet!.has(r)
          : false
    )
      continue;
    const [aft, fore] = remainders[r]!;
    const span: number = fore - aft;
    if (most === undefined) {
      centers.push(starts ? aft : 0.5 * (aft + fore));
      ends?.push(fore);
      copyLengths.push(span);
    } else {
      const steps: number = wholeAboveSteps(span, most);
      if (steps > 0xffff_ffff - centers.length) throw new RangeError("Filled line exceeds array capacity");
      const step: number = span / steps;
      for (let j: number = 0; j < steps; ++j) {
        centers.push(aft + (starts ? j : j + 0.5) * step);
        ends?.push(j + 1 === steps ? fore : aft + (j + 1) * step);
        copyLengths.push(step);
      }
    }
  }
  return { centers, copyLengths, ends };
}
