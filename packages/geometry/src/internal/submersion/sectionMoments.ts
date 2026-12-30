/**
 * Integrate a plane section from its oriented face crossings. The fan pole
 * is the first crossing, so the area products remain local to the section.
 * A hole contributes with opposite winding. Projecting onto the dominant
 * coordinate plane divides the signed area by that normal component.
 */
export function sectionMoments(
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  heights: Float64Array,
  x: number,
  y: number,
  z: number,
  gradient: number[],
): (a: number, b: number, c: number, d?: number) => void {
  const axis: number = Math.abs(x) >= Math.abs(y) && Math.abs(x) >= Math.abs(z)
    ? 0 : Math.abs(y) >= Math.abs(z) ? 1 : 2;
  const divisor: number = -2 * (axis === 0 ? x : axis === 1 ? y : z);
  const u: number = (axis + 1) % 3;
  const v: number = (axis + 2) % 3;
  const pole = new Float64Array(3);
  const start = new Float64Array(3);
  const end = new Float64Array(3);
  let anchored: boolean = false;
  let crossings: number = 0;
  return (a, b, c, d = a) => {
    const ha: number = heights[a]!, hb: number = heights[b]!;
    const hc: number = heights[c]!, hd: number = heights[d]!;
    if (Math.min(ha, hb, hc, hd) > 0 || Math.max(ha, hb, hc, hd) < 0) return;
    // On a coincident face average the sections approached from either side.
    if (ha === 0 || hb === 0 || hc === 0 || hd === 0) {
      cut(a, b, c, d, false, 0.5);
      cut(a, b, c, d, true, 0.5);
    } else cut(a, b, c, d, false, 1);
  };

  function cut(a: number, b: number, c: number, d: number, closed: boolean, weight: number): void {
    crossings = 0;
    edge(a, b, closed);
    edge(b, c, closed);
    edge(c, d, closed);
    if (d !== a) edge(d, a, closed);
    if (crossings === 0) return;
    if (!anchored) {
      pole.set(start);
      anchored = true;
      return;
    }
    const area: number = weight * (
      (start[u]! - pole[u]!) * (end[v]! - pole[v]!) -
      (start[v]! - pole[v]!) * (end[u]! - pole[u]!)
    ) / divisor;
    gradient[0] = gradient[0]! + area;
    for (let i: number = 0; i < 3; ++i) {
      const centre: number = pole[i]! + ((start[i]! - pole[i]!) + (end[i]! - pole[i]!)) / 3;
      gradient[i + 1] = gradient[i + 1]! + area * centre;
    }
  }

  function edge(i: number, j: number, closed: boolean): void {
    const p: number = heights[i]!, q: number = heights[j]!;
    const inside: boolean = closed ? p <= 0 : p < 0;
    if (inside === (closed ? q <= 0 : q < 0)) return;
    ++crossings;
    // Read a shared edge from its nearer endpoint in either winding.
    const first: boolean = Math.abs(p) < Math.abs(q) || (Math.abs(p) === Math.abs(q) && i < j);
    const a: number = first ? i : j, b: number = first ? j : i;
    const ratio: number = Math.abs(heights[a]! / heights[b]!);
    const t: number = ratio / (1 + ratio);
    const point = inside ? end : start;
    point[0] = px[a]! + t * (px[b]! - px[a]!);
    point[1] = py[a]! + t * (py[b]! - py[a]!);
    point[2] = pz[a]! + t * (pz[b]! - pz[a]!);
  }
}
