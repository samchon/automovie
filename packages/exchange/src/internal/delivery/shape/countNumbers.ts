/** Count the numbers in plain data, at any depth. */
export function countNumbers(data: unknown): number {
  if (typeof data === "number") return 1;
  if (typeof data !== "object" || data === null) return 0;
  if (ArrayBuffer.isView(data)) return data.byteLength / 8;
  return Object.values(data).reduce<number>(
    (sum, value) => sum + countNumbers(value),
    0,
  );
}
