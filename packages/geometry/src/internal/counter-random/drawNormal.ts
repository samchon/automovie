/** Box-Muller standard normal draw pair `[z0, z1]` from uniforms `u1, u2 in (0, 1]`. */
export function drawNormal(
  u1: number,
  u2: number,
): readonly [number, number] {
  const clampedU1: number = u1 > Number.MIN_VALUE ? u1 : Number.MIN_VALUE;
  const radius: number = Math.sqrt(-2 * Math.log(clampedU1));
  const theta: number = 2 * Math.PI * u2;
  return [radius * Math.cos(theta), radius * Math.sin(theta)];
}
