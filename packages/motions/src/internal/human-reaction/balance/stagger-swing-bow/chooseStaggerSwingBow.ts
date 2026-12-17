/**
 * Choose the signed bow, metres along `normal`.
 *
 * The side needing the smaller bow is taken, no wider than `widest`, and
 * none where either side already clears.
 *
 * @param plus The positive side's least bow.
 * @param minus The negative side's least bow.
 * @param widest The widest bow, metres.
 * @returns The signed bow, metres along `normal`.
 */
export function chooseStaggerSwingBow(
  plus: number,
  minus: number,
  widest: number,
): number {
  if (plus <= 0 || minus <= 0) return 0;
  return plus <= minus ? Math.min(plus, widest) : -Math.min(minus, widest);
}
