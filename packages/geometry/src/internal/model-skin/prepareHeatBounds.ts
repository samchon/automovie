/**
 * Bound consecutive groups without changing the declaration order of ties.
 * A clamped projection uses from + t * delta, so its rounded coordinates
 * lie between from and the rounded from + delta, even if that differs from
 * the supplied endpoint. For joints the minimum radius is additive.
 */
export function prepareHeatBounds(
  x: Float64Array,
  y: Float64Array,
  z: Float64Array,
  group: number,
  sources: { dx: Float64Array; dy: Float64Array; dz: Float64Array } |
    { radius: Float64Array; widening: number },
): (first: number, vx: number, vy: number, vz: number) => number {
  const boxes = new Float64Array(7 * Math.ceil(x.length / group));
  for (let start = 0, offset = 0; start < x.length; start += group, offset += 7) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity;
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    let least = Infinity;
    const end = Math.min(start + group, x.length);
    for (let i = start; i < end; ++i) {
      const a = x[i]!, b = y[i]!, c = z[i]!;
      let p = a, q = b, r = c;
      if ("radius" in sources) least = Math.min(least, sources.radius[i]!);
      else {
        p += sources.dx[i]!;
        q += sources.dy[i]!;
        r += sources.dz[i]!;
      }
      x0 = Math.min(x0, a, p);
      y0 = Math.min(y0, b, q);
      z0 = Math.min(z0, c, r);
      x1 = Math.max(x1, a, p);
      y1 = Math.max(y1, b, q);
      z1 = Math.max(z1, c, r);
    }
    boxes[offset] = x0;
    boxes[offset + 1] = y0;
    boxes[offset + 2] = z0;
    boxes[offset + 3] = x1;
    boxes[offset + 4] = y1;
    boxes[offset + 5] = z1;
    boxes[offset + 6] = least;
  }
  return (first, vx, vy, vz) => {
    const offset = 7 * (first / group);
    const a = Math.max(0, boxes[offset]! - vx, vx - boxes[offset + 3]!);
    const b = Math.max(0, boxes[offset + 1]! - vy, vy - boxes[offset + 4]!);
    const c = Math.max(0, boxes[offset + 2]! - vz, vz - boxes[offset + 5]!);
    const distance = Math.sqrt(a * a + b * b + c * c);
    return "radius" in sources ? boxes[offset + 6]! + sources.widening * distance : distance;
  };
}
