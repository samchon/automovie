export function subdivisionEdgeSmoothness(sharpness: number): number {
  return sharpness >= 1 ? 0 : 1 - sharpness;
}
