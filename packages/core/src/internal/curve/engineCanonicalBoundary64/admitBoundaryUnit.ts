export function admitBoundaryUnit(value: number): void {
  if (value < 0 || value > 1)
    throw new Error("Boundary phases must lie in [0,1]");
}
