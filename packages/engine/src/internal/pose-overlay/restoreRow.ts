/* Restore only the components overwritten by a candidate. */
export function restoreRow(
  source: Float64Array,
  target: Float64Array,
  row: number,
  width: number,
): void {
  const start: number = row * width;
  const end: number = start + width;
  for (let index: number = start; index < end; ++index)
    target[index] = source[index]!;
}
