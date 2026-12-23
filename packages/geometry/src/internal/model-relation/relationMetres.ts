/** Write a length for a refusal, to a tenth of a micrometre. */
export function relationMetres(length: number): string {
  return `${Number(length.toFixed(7))} m`;
}
