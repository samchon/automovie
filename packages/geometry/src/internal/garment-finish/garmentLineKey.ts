/** Name the line between two points of a cloth, whichever comes first. */
export function garmentLineKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}
