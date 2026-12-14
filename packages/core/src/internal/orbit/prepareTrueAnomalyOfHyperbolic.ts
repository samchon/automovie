/** Read true anomaly from a hyperbola's hyperbolic anomaly in radians (poliastro 21fd771, MIT). */

export function prepareTrueAnomalyOfHyperbolic(
  ecc: number,
): (f: number) => number {
  const root: number = Math.sqrt((ecc + 1) / (ecc - 1));
  return (f: number): number => 2 * Math.atan(root * Math.tanh(f / 2));
}
