/**
 * Take a stable signed mean.
 *
 * An exact cancelling zero is valid in Cartesian space.
 */
export function averageParameterSweepPoints(
  xs: Float64Array,
  ys: Float64Array,
  weights: Float64Array,
  out: Float64Array,
): void {
  let maximumX: number = 0,
    maximumY: number = 0,
    total: number = 0;
  for (let k: number = 0; k < xs.length; k++) {
    if (weights[k]! <= 0)
      throw new Error("parameter sweep average needs positive weights");
    maximumX = Math.max(maximumX, Math.abs(xs[k]!));
    maximumY = Math.max(maximumY, Math.abs(ys[k]!));
    total += weights[k]!;
  }
  // Divide by the coordinate magnitude before applying fractional weights: an
  // ordinary positive subnormal constant then averages to itself, not zero.
  let normalizedX: number = 0,
    normalizedY: number = 0;
  for (let k: number = 0; k < xs.length; k++) {
    normalizedX += weights[k]! * (maximumX === 0 ? 0 : xs[k]! / maximumX);
    normalizedY += weights[k]! * (maximumY === 0 ? 0 : ys[k]! / maximumY);
  }
  normalizedX /= total;
  normalizedY /= total;
  const x: number = maximumX * normalizedX,
    y: number = maximumY * normalizedY;
  if ((normalizedX !== 0 || normalizedY !== 0) && x === 0 && y === 0)
    throw new Error("parameter sweep average is not representable");
  out[0] = x;
  out[1] = y;
}
