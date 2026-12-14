/** Read true anomaly from an ellipse's eccentric anomaly in radians (poliastro 21fd771, MIT). */

export function prepareTrueAnomalyOfEccentric(
  ecc: number,
): (e: number) => number {
  const root: number = Math.sqrt((1 + ecc) / (1 - ecc));
  return (e: number): number => 2 * Math.atan(root * Math.tan(e / 2));
}
