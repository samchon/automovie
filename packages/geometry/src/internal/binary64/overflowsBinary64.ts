/** Whether a rounded binary64 result overflowed to an infinity. */
export function overflowsBinary64(value: number): boolean {
  return value === Infinity || value === -Infinity;
}
