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
  const stack: [ILawSample, ILawSample, ILawSample][] = [
    [first, inside(first, last, 0.5), last],
  ];
  while (stack.length > 0) {
    const [low, middle, high] = stack.pop()!;
    const left: ILawSample = inside(low, high, 0.25);
    const right: ILawSample = inside(low, high, 0.75);
    const span: number = high.value - low.value;
    const straight: boolean =
      Math.abs(left.value - low.value - 0.25 * span) <= miss &&
      Math.abs(middle.value - low.value - 0.5 * span) <= miss &&
      Math.abs(right.value - low.value - 0.75 * span) <= miss;
    if (straight || high.at - low.at <= miss) {
      samples.push(high);
      continue;
    }
    stack.push([middle, right, high]);
    stack.push([low, left, middle]);
  }
  return samples;

  function sample(at: number): ILawSample {
    return { at, value: read(at) };
  }

  function inside(low: ILawSample, high: ILawSample, part: number): ILawSample {
    return sample(low.at + part * (high.at - low.at));
  }
}
