export function bump(base: number, height: number): number {
  if (height < 0) throw new Error(`An additive piece has a height of ${height} mm`);
  return base + height;
}
