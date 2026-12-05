
export function admitsGjkRadius(radius: number): boolean {
  return Number.isFinite(radius) && radius >= 0;
}
