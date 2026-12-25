import type { IConjugateGradientSystem } from "./IConjugateGradientSystem";

/**
 * Solve a symmetric positive system by conjugate gradients with its diagonal as
 * the preconditioner (Hestenes and Stiefel 1952).
 *
 * The channels share the products with the matrix and nothing else: each stops
 * by its own residual, and its answer is the one it would have alone. A channel
 * without a load answers zero, and one whose direction has no positive energy
 * keeps the answer it has.
 *
 * @returns The answers, `channels` numbers per row.
 */
export function solveConjugateGradients(
  system: IConjugateGradientSystem,
): Float64Array {
  const { diagonal, apply, load, channels, tolerance, limit }: IConjugateGradientSystem = system;
  const rows: number = diagonal.length;
  const answer: Float64Array = new Float64Array(rows * channels);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(rows * channels);
  const product: Float64Array = new Float64Array(rows * channels);
  const left: Float64Array = new Float64Array(channels);
  const power: Float64Array = new Float64Array(channels);
  const next: Float64Array = new Float64Array(channels);
  const energy: Float64Array = new Float64Array(channels);
  const step: Float64Array = new Float64Array(channels);
  for (let i: number = 0, k: number = 0; i < rows; ++i)
    for (let c: number = 0; c < channels; ++c, ++k) {
      const r: number = residual[k]!;
      const z: number = r / diagonal[i]!;
      direction[k] = z;
      left[c] = left[c]! + r * r;
      power[c] = power[c]! + r * z;
    }
  const goal: Float64Array = left.map(
    (value: number): number => tolerance * value,
  );

  for (let pass: number = 0; pass < limit; ++pass) {
    if (left.every((value: number, c: number): boolean => !(value > goal[c]!)))
      break;
    apply(direction, product);
    energy.fill(0);
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k)
        energy[c] = energy[c]! + direction[k]! * product[k]!;
    for (let c: number = 0; c < channels; ++c) {
      if (!(energy[c]! > 0)) goal[c] = Infinity;
      step[c] = left[c]! > goal[c]! ? power[c]! / energy[c]! : 0;
    }
    left.fill(0);
    next.fill(0);
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k) {
        answer[k] = answer[k]! + step[c]! * direction[k]!;
        const r: number = residual[k]! - step[c]! * product[k]!;
        residual[k] = r;
        left[c] = left[c]! + r * r;
        next[c] = next[c]! + r * (r / diagonal[i]!);
      }
    for (let c: number = 0; c < channels; ++c) {
      step[c] = power[c]! > 0 ? next[c]! / power[c]! : 0;
      power[c] = next[c]!;
    }
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k)
        direction[k] = residual[k]! / diagonal[i]! + step[c]! * direction[k]!;
  }
  return answer;
}
