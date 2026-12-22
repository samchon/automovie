/**
 * Bend the share of a swing's time so that it is half where the swing is highest.
 *
 * It is the one fractional linear map that keeps 0 and 1 and takes `peak` to a half,
 * so it keeps the order and stays smooth. `1 - peak` turns it back.
 *
 * @param peak The share at which the swing is highest, between 0 and 1.
 */
export function peakShare(share: number, peak: number): number {
  return share * (1 - peak) / (peak + share * (1 - 2 * peak));
}
