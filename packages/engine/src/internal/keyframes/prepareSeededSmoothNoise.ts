import type { IAutoMovieRandom } from "@automovie/interface";

/** Bind an indexed spectrum inside a contact-preserving motion window. */
export function prepareSeededSmoothNoise(
  random: IAutoMovieRandom,
  duration: number,
  maxFrequency: number,
  terms: number = 4,
): (ratio: number) => number {
  if (duration <= 0 || maxFrequency <= 0 || terms <= 0)
    throw new Error("Smooth noise needs a positive duration, frequency and term count");
  const rates: number[] = [];
  const phases: number[] = [];
  for (let k: number = 0; k < terms; ++k) {
    const frequency: number =
      maxFrequency * (0.3 + 0.7 * random.float(2 * k));
    rates.push(2 * Math.PI * frequency);
    phases.push(2 * Math.PI * random.float(2 * k + 1));
  }
  const oscillations: ((u: number) => number)[] = rates.map(
    (rate: number, k: number): ((u: number) => number) => {
      const phase = phases[k]!;
      return (ratio: number): number =>
        Math.sin(rate * ratio * duration + phase);
    },
  );
  const normalizer = Math.sqrt(terms);
  return (ratio: number): number => {
    if (ratio <= 0 || ratio >= 1) return 0;
    let sum: number = 0;
    for (let k: number = 0; k < terms; ++k) sum += oscillations[k]!(ratio);
    const bump = 16 * ratio * ratio * (1 - ratio) * (1 - ratio);
    return (bump * bump * sum) / normalizer;
  };
}
