/**
 * Metres on the rig per metre of recording, or why the lengths cannot give a scale.
 * Both lengths are sums of distances between successive points, in metres.
 */
export function clipChainRatio(
  rig: number,
  recording: number,
): number | string {
  if (rig === 0) return "has no length in the rig";
  if (recording === 0) return "has no length in the recording";
  // A sum of distances can overflow before the division.
  if (rig === Infinity || recording === Infinity)
    return "has a length outside the range of binary64";
  const ratio: number = rig / recording;
  // The quotient can overflow or round down to zero.
  return ratio === Infinity || ratio === 0
    ? "needs a scale outside the positive range of binary64"
    : ratio;
}
