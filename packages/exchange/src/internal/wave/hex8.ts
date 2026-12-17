/** Render an unsigned 32-bit WAVE field in hexadecimal. */
export function hex8(value: number): string {
  return `0x${(value >>> 0).toString(16).padStart(8, "0")}`;
}
