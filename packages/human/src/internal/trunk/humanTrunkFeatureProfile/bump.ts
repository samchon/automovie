export function bump(rho: number): number {
  return rho >= 1 ? 0 : (1 - rho * rho) ** 3;
}
