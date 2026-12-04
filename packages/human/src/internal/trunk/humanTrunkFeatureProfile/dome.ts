export function dome(rho: number, aspect: number): number {
  if (rho >= 1) return 0;

  const x: number = rho * rho;
  const a: number = 3 - 1 / (1 + aspect * aspect);

  return (1 - x) ** 3 * (1 + a * x);
}
