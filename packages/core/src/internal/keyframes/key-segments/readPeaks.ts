import type { ISpan } from "./ISpan";

export function readPeaks(
  spans: readonly ISpan[],
): (index: number) => number | undefined {
  const peaks: (number | undefined)[] = spans.map(
    (span: ISpan): number | undefined => span.peak,
  );
  return (index: number): number | undefined => peaks[index];
}
