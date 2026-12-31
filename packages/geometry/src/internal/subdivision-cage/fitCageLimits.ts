import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { separationScale } from "../shape-separation/separationScale";
import type { ICageLimitFit } from "./ICageLimitFit";
import type { ICageLinks } from "./ICageLinks";
import { writeCageLimits } from "./writeCageLimits";

const DAMPING: number = 0.85;

/**
 * Move the free controls of a cage until their limit positions reach targets.
 *
 * One damped step is followed by BiCGSTAB on the limit stencil. Its running
 * residual only steers the iteration. The returned error is always measured
 * on the returned controls, which are the best of all measured ones.
 *
 * @param scale Size of the cage.
 * @reference [van der Vorst, "Bi-CGSTAB"](https://doi.org/10.1137/0913035)
 *   for the iteration on a nonsymmetric operator.
 */
export function fitCageLimits(
  links: ICageLinks,
  held: ReadonlySet<number>,
  start: Float64Array,
  targets: Float64Array,
  scale: number,
  tolerance: number,
  maxIterations: number,
): ICageLimitFit {
  const length: number = start.length;
  const current: Float64Array = start.slice();
  const best: Float64Array = start.slice();
  const limits: Float64Array = new Float64Array(length);
  const centers: Float64Array = new Float64Array((3 * links.quads.length) / 4);
  let evaluations: number = 0;
  const apply = (points: Float64Array, out: Float64Array): void => {
    writeCageLimits(links, held, points, centers, out);
    evaluations += length / 3;
  };

  let freeError: number = 0;
  let heldError: number = 0;
  const measure = (): number => {
    apply(current, limits);
    freeError = 0;
    heldError = 0;
    for (let v: number = 0; v < length; v += 3) {
      const distance: number = hypotBinary64(
        targets[v]! - limits[v]!,
        targets[v + 1]! - limits[v + 1]!,
        targets[v + 2]! - limits[v + 2]!,
      );
      if (held.has(v / 3)) heldError = Math.max(heldError, distance);
      else freeError = Math.max(freeError, distance);
    }
    return Math.max(freeError, heldError);
  };

  const initialError: number = measure();
  // Differences between targets and limit positions must not overflow.
  if (initialError === Infinity)
    throw new RangeError("Cage targets exceed the representable range.");
  let error: number = initialError;
  let iterations: number = 0;
  let diverged: boolean = false;
  const divergeLimit: number =
    4 * initialError + 10 * tolerance + scale * 1e-9;
  /** Measure the current controls, keep them if best and tell whether they diverged. */
  const admit = (): boolean => {
    const measured: number = measure();
    if (measured < error) {
      error = measured;
      best.set(current);
    }
    return measured > divergeLimit;
  };

  if (freeError > tolerance && maxIterations > 0) {
    ++iterations;
    for (let k: number = 0; k < length; ++k)
      if (held.has((k - (k % 3)) / 3) === false)
        current[k]! += DAMPING * (targets[k]! - limits[k]!);
    diverged = admit();
  }

  if (diverged === false && freeError > tolerance && iterations < maxIterations) {
    // Products of residuals must neither overflow nor vanish.
    const unit: number = separationScale(Math.max(scale, initialError));
    const residual: Float64Array = new Float64Array(length);
    const shadow: Float64Array = new Float64Array(length);
    const direction: Float64Array = new Float64Array(length);
    const image: Float64Array = new Float64Array(length);
    const half: Float64Array = new Float64Array(length);
    const halfImage: Float64Array = new Float64Array(length);
    const dot = (a: Float64Array, b: Float64Array): number => {
      let sum: number = 0;
      for (let k: number = 0; k < length; ++k) sum += a[k]! * b[k]!;
      return sum;
    };
    const widest = (vector: Float64Array): number => {
      let worst: number = 0;
      for (let v: number = 0; v < length; v += 3)
        worst = Math.max(
          worst,
          hypotBinary64(vector[v]!, vector[v + 1]!, vector[v + 2]!),
        );
      return worst / unit;
    };
    const applyFree = (points: Float64Array, out: Float64Array): void => {
      apply(points, out);
      for (const v of held) if (3 * v < length) out.fill(0, 3 * v, 3 * v + 3);
    };
    let previous: number = 1;
    let alpha: number = 1;
    let omega: number = 1;
    let shadowNorm: number = 0;
    const restart = (): void => {
      shadow.set(residual);
      shadowNorm = Math.sqrt(dot(shadow, shadow));
      direction.fill(0);
      image.fill(0);
      previous = 1;
      alpha = 1;
      omega = 1;
    };
    const restartFromMeasured = (): void => {
      for (let k: number = 0; k < length; ++k)
        residual[k] = held.has((k - (k % 3)) / 3)
          ? 0
          : (targets[k]! - limits[k]!) * unit;
      restart();
    };
    restartFromMeasured();

    let measured: boolean = true;
    while (freeError > tolerance && iterations < maxIterations) {
      const norm: number = Math.sqrt(dot(residual, residual));
      if (norm === 0) break;
      const rho: number = dot(shadow, residual);
      // A residual orthogonal to its shadow gives no direction.
      if (Math.abs(rho) <= Number.EPSILON * norm * shadowNorm) {
        restart();
        continue;
      }
      ++iterations;
      const beta: number = (rho / previous) * (alpha / omega);
      for (let k: number = 0; k < length; ++k)
        direction[k] =
          residual[k]! + beta * (direction[k]! - omega * image[k]!);
      applyFree(direction, image);
      const curvature: number = dot(shadow, image);
      if (Math.abs(curvature) <= Number.EPSILON * Number.EPSILON * Math.abs(rho))
        break;
      alpha = rho / curvature;
      for (let k: number = 0; k < length; ++k)
        half[k] = residual[k]! - alpha * image[k]!;
      omega = 0;
      if (widest(half) > tolerance) {
        applyFree(half, halfImage);
        const square: number = dot(halfImage, halfImage);
        if (square > 0) omega = dot(halfImage, half) / square;
      }
      for (let k: number = 0; k < length; ++k) {
        current[k]! += (alpha * direction[k]! + omega * half[k]!) / unit;
        residual[k] = half[k]! - omega * halfImage[k]!;
      }
      previous = rho;
      freeError = widest(residual);
      measured = false;
      if (
        omega !== 0 &&
        freeError > tolerance &&
        freeError <= divergeLimit &&
        iterations < maxIterations
      )
        continue;
      diverged = admit();
      measured = true;
      if (diverged) break;
      // The running residual drifts from the measured one by rounding.
      if (freeError > tolerance) restartFromMeasured();
    }
    if (measured === false) diverged = admit();
  }

  return {
    control: best,
    initialError,
    error,
    iterations,
    failedReason:
      error <= tolerance
        ? null
        : diverged
          ? "diverged"
          : freeError <= tolerance
            ? "pinned-target-out-of-tolerance"
            : iterations >= maxIterations
              ? "max-iterations-exceeded"
              : "breakdown",
    evaluations,
  };
}
