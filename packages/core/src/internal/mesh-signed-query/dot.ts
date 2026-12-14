export function dot(a: readonly number[], b: readonly number[]): number {
  return a.reduce(
    (total: number, value: number, axis: number): number =>
      total + value * b[axis]!,
    0,
  );
}
