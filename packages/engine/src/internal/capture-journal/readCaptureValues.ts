/** Read a stored array in order, copying it only when an item changes. */
export function readCaptureValues<T>(
  value: unknown,
  read: (item: unknown, index: number) => T | null,
): readonly T[] | null {
  if (!Array.isArray(value)) return null;
  let copies: T[] | undefined;
  for (let index: number = 0; index < value.length; ++index) {
    const item: unknown = value[index];
    const admitted: T | null = read(item, index);
    if (admitted === null) return null;
    if (copies === undefined && admitted !== item)
      copies = value.slice(0, index) as T[];
    copies?.push(admitted);
  }
  return copies ?? (value as readonly T[]);
}
