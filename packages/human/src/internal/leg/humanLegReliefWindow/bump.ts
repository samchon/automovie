export function bump(u: number, apex: number): number {
  const r: number = u < apex ? (apex - u) / apex : (u - apex) / (1 - apex);
  return r >= 1 ? 0 : (1 - r * r) ** 2;
}
