export function pedalPlane(seatHeight: number): number {
  const z: number = seatHeight * 100;
  return 78.96 - 0.15 * z - 0.0173 * z * z;
}
