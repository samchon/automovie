export function unit(vector: readonly number[]): number[] {
  const length: number = Math.hypot(...vector);
  // Own norm can overflow binary64 on large edge cross products.
  if (length <= 0 || length === Infinity)
    throw new Error(
      "Signed mesh features need nonzero normals without overflow.",
    );
  return vector.map((value: number): number => value / length);
}
