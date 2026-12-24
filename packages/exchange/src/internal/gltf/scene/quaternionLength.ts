/** Measures one stored quaternion and refuses one that names no rotation. */
export function quaternionLength(
  values: readonly number[],
  at: number,
  path: string,
): number {
  const length: number = Math.hypot(
    values[at]!,
    values[at + 1]!,
    values[at + 2]!,
    values[at + 3]!,
  );
  // Components near the largest double overflow the length.
  if (length === 0 || length === Infinity)
    throw new Error(`${path} has the length ${length} and names no rotation.`);
  return length;
}
