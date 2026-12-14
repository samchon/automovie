/** Locate the slot by its projected instant, even if the quotient rounded. */
export function preparePlaybackSlot(
  base: number,
  step: number,
  at: (slot: number) => number,
): (t: number) => number {
  return (t: number): number => {
    // Far seconds can overflow their difference.
    const difference: number = t - base;
    const quotient: number =
      Math.abs(difference) === Infinity
        ? t / step - base / step
        : difference / step;
    const slot: number = Math.floor(quotient);
    if (t < at(slot)) return slot - 1;
    return t >= at(slot + 1) ? slot + 1 : slot;
  };
}
