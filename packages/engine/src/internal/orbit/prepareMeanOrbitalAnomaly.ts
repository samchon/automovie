/** Read mean anomaly in radians by poliastro 21fd771's elliptic and hyperbolic conversions (MIT). */

export function prepareMeanOrbitalAnomaly(ecc: number): (nu: number) => number {
  if (ecc < 1) {
    const root: number = Math.sqrt((1 - ecc) / (1 + ecc));
    return (nu: number): number => {
      const e: number = 2 * Math.atan(root * Math.tan(nu / 2));
      return e - ecc * Math.sin(e);
    };
  }
  const root: number = Math.sqrt((ecc - 1) / (ecc + 1));
  return (nu: number): number => {
    const f: number = 2 * Math.atanh(root * Math.tan(nu / 2));
    return ecc * Math.sinh(f) - f;
  };
}
