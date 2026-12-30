import type { IAutoMovieModelScaleProfile } from "@automovie/interface";

/** Validate once, then locate the two samples bracketing any requested position. */
export function prepareScaleProfile({ samples }: IAutoMovieModelScaleProfile): (at: number) => number {
  if (samples.length < 2) throw new RangeError("A scale profile needs two samples");
  let previous = -Infinity;
  for (const [at, scale] of samples) {
    if (!(Number.isFinite(at) && at > previous && Number.isFinite(scale) && scale > 0))
      throw new RangeError("Profile positions must increase and scales must be positive and finite");
    previous = at;
  }
  return (at) => {
    let low = 0;
    let high = samples.length - 1;
    if (!(at >= samples[low]![0] && at <= samples[high]![0]))
      throw new RangeError("A profile position lies outside the sample range");
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (samples[mid]![0] > at) high = mid;
      else low = mid;
    }
    const [a, left] = samples[low]!;
    const [b, right] = samples[high]!;
    if (at === a) return left;
    if (at === b) return right;
    const t = profileFraction(at, a, b);
    return t <= 0.5 ? left + t * (right - left) : right + (1 - t) * (left - right);
  };
}

/** A finite interval may span more than the largest representable difference. */
export function profileFraction(at: number, a: number, b: number): number {
  return Number.isFinite(b - a)
    ? (at - a) / (b - a)
    : (at / 2 - a / 2) / (b / 2 - a / 2);
}
