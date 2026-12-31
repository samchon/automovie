/**
 * Turn a relative limit into an absolute one for a reference length.
 *
 * `characteristic` stands in only for a reference of exactly zero. A share
 * outside `[0, policy]`, a negative or infinite reference, or a zero reference
 * without a positive finite stand-in gives NaN, which no error satisfies. A NaN
 * operand carries through the product.
 */
export function relativeTolerance(
  reference: number,
  characteristic: number | undefined,
  share: number,
  policy: number,
): number {
  if (share < 0 || share > policy || reference < 0 || reference === Infinity)
    return NaN;
  const scale: number | undefined = reference === 0 ? characteristic : reference;
  return scale === undefined || scale <= 0 || scale === Infinity
    ? NaN
    : share * scale;
}
