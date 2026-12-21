/**
 * Neutral lumbar and thoracic reference heights, mm. ANSUR II's hip and
 * mid-hip to cervicale stature fractions and de Leva's omphalion and xiphion
 * fractions of that span are documented in docs/anatomy/skeleton.md.
 */
export function humanSpineStations(stature: number): [number, number] {
  const hip: number = 0.518 * stature;
  const span: number = 0.3425 * stature;
  return [hip + 0.245 * span, hip + 0.617 * span];
}
