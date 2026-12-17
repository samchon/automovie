/**
 * Certify each triangle in its previous tangent plane over linear travel.
 *
 * Smith, Bijective Parameterization with Free Boundaries (2015), eq. 3.4.
 * Project the moving area vector onto the old normal. The signed area is
 * A(1-t)^2 + B(1-t)t + Ct^2. For A,C positive, strict positivity requires
 * B > -2 sqrt(AC). Reserve 128 roundoffs of the edge product squared for
 * the edge differences, cross products and signed sums in this test.
 */
export function inspectGarmentStep(
  indices: readonly number[],
  start: Float64Array,
  end: Float64Array,
): number | null {
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const x: number = start[b]! - start[a]!;
    const y: number = start[b + 1]! - start[a + 1]!;
    const z: number = start[b + 2]! - start[a + 2]!;
    const u: number = start[c]! - start[a]!;
    const v: number = start[c + 1]! - start[a + 1]!;
    const w: number = start[c + 2]! - start[a + 2]!;
    const dx: number = end[b]! - end[a]!;
    const dy: number = end[b + 1]! - end[a + 1]!;
    const dz: number = end[b + 2]! - end[a + 2]!;
    const du: number = end[c]! - end[a]!;
    const dv: number = end[c + 1]! - end[a + 1]!;
    const dw: number = end[c + 2]! - end[a + 2]!;
    const nx: number = y * w - z * v;
    const ny: number = z * u - x * w;
    const nz: number = x * v - y * u;
    const first: number = nx * nx + ny * ny + nz * nz;
    const last: number = nx * (dy * dw -
      dz * dv) +
      ny * (dz * du -
      dx * dw) +
      nz * (dx * dv -
      dy * du);
    const mixed: number = nx * (y * dw - z * dv + dy * w - dz * v) +
      ny * (z * du - x * dw + dz * u - dx * w) +
      nz * (x * dv - y * du + dx * v - dy * u);
    const scale: number = Math.max(x * x + y * y + z * z, dx * dx + dy * dy + dz * dz) *
      Math.max(u * u + v * v + w * w, du * du + dv * dv + dw * dw);
    const error: number = 128 * Number.EPSILON * scale;
    if (!(Number.isFinite(scale) && error > 0 && first > error && last > error &&
        mixed + 2 * Math.sqrt(first - error) * Math.sqrt(last - error) > 2 * error)) return i /
          3;
  }
  return null;
}
