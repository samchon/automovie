/** One value of a law. */
export interface ILawSample {
  /** Where the law was read. */
  readonly at: number;

  /** What it gives there. */
  readonly value: number;
}

/**
 * Read a law at so many places that the straight line between two of them misses it by no
 * more than `miss`.
 *
 * A stretch is halved until it holds that at each quarter of its length, or until it is as
 * short as `miss`, where a law may jump.
 *
 * @returns The values from `from` to `to`, both included.
 */
export function sampleLaw(from: number, to: number, read: (at: number) => number, miss: number): readonly ILawSample[] {
  const first: ILawSample = { at: from, value: read(from) };
  const samples: ILawSample[] = [first];
  divide(first, { at: to, value: read(to) });
  return samples;

  function divide(low: ILawSample, high: ILawSample): void {
    const inner: readonly ILawSample[] = [0.25, 0.5, 0.75].map((part): ILawSample => {
      const at: number = low.at + part * (high.at - low.at);
      return { at, value: read(at) };
    });
    const straight: boolean = inner.every(({ value }, index): boolean =>
      Math.abs(value - low.value - ((index + 1) / 4) * (high.value - low.value)) <= miss);
    if (straight || high.at - low.at <= miss) {
      samples.push(high);
      return;
    }
    divide(low, inner[1]!);
    divide(inner[1]!, high);
  }
}
