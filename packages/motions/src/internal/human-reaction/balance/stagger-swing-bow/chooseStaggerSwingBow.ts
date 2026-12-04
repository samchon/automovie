/**
 * The bow taken: the side needing the smaller, no wider than `widest`, and
 * none where either side already clears.
 * Parameter plus: The positive side's least bow.
 * Parameter minus: The negative side's least bow.
 * Parameter widest: The widest bow, metres.
 * Returns: The signed bow, metres along `normal`.
 */
export function chooseStaggerSwingBow(plus: number, minus: number, widest: number): number {
  if (plus <= 0 || minus <= 0) return 0;
  return plus <= minus ? Math.min(plus, widest) : -Math.min(minus, widest);
}
