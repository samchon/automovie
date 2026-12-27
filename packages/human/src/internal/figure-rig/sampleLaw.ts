import type { ILawSample } from "./ILawSample";

/**
 * Read a law at so many places that the straight line between two of them misses it by no
 * more than `miss`.
 *
 * A stretch is halved until it holds that at each quarter of its length, or until it is as
 * short as `miss`, where a law may jump.
 *
 * @returns The values from `from` to `to`, both included.
 */
export function sampleLaw(
  from: number,
  to: number,
  read: (at: number) => number,
  miss: number,
): readonly ILawSample[] {
  const first: ILawSample = sample(from);
  const last: ILawSample = sample(to);
  const samples: ILawSample[] = [first];
  divide(first, inside(first, last, 0.5), last);
  return samples;

  function sample(at: number): ILawSample {
    return { at, value: read(at) };
  }

  function inside(low: ILawSample, high: ILawSample, part: number): ILawSample {
    return sample(low.at + part * (high.at - low.at));
  }

  /** The quarters of a stretch are the middles of its halves, so no place is read twice. */
  function divide(low: ILawSample, middle: ILawSample, high: ILawSample): void {
    const inner: readonly ILawSample[] = [
      inside(low, high, 0.25),
      middle,
      inside(low, high, 0.75),
    ];
    const straight: boolean = inner.every(({ value }, index): boolean =>
      Math.abs(value - low.value - ((index + 1) / 4) * (high.value - low.value)) <= miss);
    if (straight || high.at - low.at <= miss) {
      samples.push(high);
      return;
    }
    divide(low, inner[0]!, middle);
    divide(middle, inner[2]!, high);
  }
}
