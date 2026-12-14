/** Number of coefficients of one coordinate series of the given order. */
export function harmonicWidth(order: number): number {
  return 2 * order + 1;
}
