/** Elapsed seconds from each preceding sample. */
export function sampleSteps(times: readonly number[]): number[] {
  return times.map((time: number, index: number): number =>
    index === 0 ? 0 : time - times[index - 1]!,
  );
}
