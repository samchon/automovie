/** Append the eligible suffix of one bucket for a combined sort. */
export function appendCordCandidates(
  bucket: readonly number[],
  minimum: number,
  candidates: number[],
): void {
  for (let i: number = bucket.length - 1; i >= 0; --i) {
    const segment: number = bucket[i]!;
    if (segment < minimum) break;
    candidates.push(segment);
  }
}
