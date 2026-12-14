export function decaySubdivisionSharpness(sharpness: number): number {
  return sharpness >= 10 ? 10 : Math.max(0, sharpness - 1);
}
