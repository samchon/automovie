/**
 * Raise scalar degree without changing its polynomial; a requested reduction
 * rejects.
 */
export function elevateBernsteinScalar(
  c: readonly number[],
  degree: number,
): number[] {
  if (degree < c.length - 1)
    throw new Error("Degree reduction is not an elevation");
  let out: number[] = [...c];
  while (out.length <= degree) {
    const n: number = out.length;
    out = Array.from({ length: n + 1 }, (_: unknown, i: number): number =>
      i === 0
        ? out[0]!
        : i === n
          ? out[n - 1]!
          : (i / n) * out[i - 1]! + (1 - i / n) * out[i]!,
    );
  }
  return out;
}
