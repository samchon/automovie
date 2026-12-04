/*
 * The length a stance's rockers take their shares of: a stance with both
 * ends its own; an opening or closing one the gait's cruising stance, or, for
 * a raised gait's closing stance, which lands heel first, `landing`.
 * Parameter strike: Its strike, seconds, or `-Infinity` for the opening stance.
 * Parameter toeOff: Its toe-off, seconds, or `Infinity` for the closing stance.
 * Parameter typical: The gait's cruising stance, seconds.
 * Parameter raised: How far the gait holds the heel up, degrees.
 * Parameter landing: A raised gait's closing stance, seconds.
 * Returns: Seconds.
 */
export function walkFootStanceSpan(
  strike: number,
  toeOff: number,
  typical: number,
  raised: number,
  landing: number,
): number {
  const struck: boolean = strike > -Infinity;
  const leaves: boolean = toeOff < Infinity;
  if (struck && leaves) return toeOff - strike;
  return raised > 0 && struck ? landing : typical;
}
