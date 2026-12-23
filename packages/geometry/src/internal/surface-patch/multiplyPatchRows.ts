/** Form `left^T right` from the rows of both. */
export function multiplyPatchRows(
  left: readonly ReadonlyMap<number, number>[],
  right: (row: number) => ReadonlyMap<number, number>,
  size: number,
): Map<number, number>[] {
  const out: Map<number, number>[] = Array.from(
    { length: size },
    () => new Map<number, number>(),
  );
  left.forEach((row, v): void => {
    if (row.size === 0) return;
    const other: ReadonlyMap<number, number> = right(v);
    for (const [i, a] of row) {
      const entries: Map<number, number> = out[i]!;
      for (const [j, b] of other)
        if (j <= i) entries.set(j, (entries.get(j) ?? 0) + a * b);
    }
  });
  // Rounding must not make the two triangles differ.
  out.forEach((row, i): void => {
    for (const [j, value] of row) if (j < i) out[j]!.set(i, value);
  });
  return out;
}
