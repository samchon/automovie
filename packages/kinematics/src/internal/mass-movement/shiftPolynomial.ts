/** Write the same polynomial from another begin on. */
export function shiftPolynomial(
  coefficients: readonly number[],
  by: number,
): number[] {
  const shifted: number[] = [...coefficients];
  for (let first: number = 0; first < shifted.length; ++first)
    for (let order: number = shifted.length -
      2; order >= first; --order)
      shifted[order]! += by * shifted[order +
      1]!;
  return shifted;
}
