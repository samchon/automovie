
export function admitsGjkFloor(floor: number | undefined): boolean {
  return floor === undefined || Number.isFinite(floor);
}
