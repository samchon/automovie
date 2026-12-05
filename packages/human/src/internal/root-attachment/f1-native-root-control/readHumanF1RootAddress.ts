/**
 * Preserve the original address residual and unwrapped phase under the same
 * raw-coordinate increment.
 */
export function readHumanF1RootAddress(
  original: readonly [number, number],
  target: readonly [number, number],
  baseline: readonly [number, number],
): [number, number] {
  const phase: number = target[1] - baseline[1];
  return [
    original[0] + (target[0] - baseline[0]),
    original[1] + phase - 2 * Math.PI * Math.round(phase / (2 * Math.PI)),
  ];
}
