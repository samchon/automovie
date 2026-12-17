import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Arrange both diagonals before releasing a sheared cut. On a triangulated
 * quad the opposing-corner link across its diagonal gives the missing flat
 * bias length. This link only guides placement, never the material law.
 *
 * Minimize squared length errors by the same diagonal majorization and
 * accelerated restart as equilibrateSkirt. Pins contribute only one unit
 * to the free endpoint's bound. Each proposal must clear the skin planes.
 */
export function arrangeSkirtBias(
  p: Float64Array,
  columns: number,
  edges: readonly ISkirtEdge[],
  planes: readonly ISkirtPlane[],
  margin: number,
  stretch: number,
  sweeps: number,
): void {
  const degree: Float64Array = new Float64Array(p.length / 3);
  const links: ISkirtEdge[] = [];
  for (const edge of edges) {
    const a: number = Math.min(edge.a, edge.b);
    const b: number = Math.max(edge.a, edge.b);
    if (b < columns) continue;
    if (edge.bend && (Math.floor(a / columns) + 1 !== Math.floor(b / columns) ||
        (a % columns !== (b +
          1) % columns &&
          b % columns !== (a +
          1) % columns))) continue;
    links.push(edge);
    degree[b]! += a < columns ? 1 : 2;
    if (a >= columns) degree[a]! += 2;
  }
  function exceeded({ a, b, rest }: ISkirtEdge): boolean {
    return Math.hypot(p[3 * a]! - p[3 * b]!, p[3 * a + 1]! - p[3 * b + 1]!,
      p[3 * a + 2]! - p[3 * b + 2]!) / rest - 1 > stretch;
  }
  const last: Float64Array = p.slice();
  const trial: Float64Array = p.slice();
  const correction: Float64Array = new Float64Array(p.length);
  let t: number = 1;
  for (let n: number = 0; n < sweeps && links.some(exceeded); ++n) {
    correction.fill(0);
    for (const { a, b, rest } of links) {
      const i: number = 3 * a;
      const j: number = 3 * b;
      const distance: number = Math.hypot(
        trial[i]! - trial[j]!,
        trial[i + 1]! - trial[j + 1]!,
        trial[i + 2]! - trial[j + 2]!,
      );
      if (!distance) continue;
      const scale: number = rest / distance - 1;
      for (let k: number = 0; k < 3; ++k) {
        const delta: number = scale * (trial[i + k]! - trial[j + k]!);
        correction[i + k]! += delta;
        correction[j + k]! -= delta;
      }
    }
    for (let i: number = 3 * columns; i < p.length; ++i)
      p[i] = trial[i]! + correction[i]! / degree[Math.floor(i / 3)]!;
    for (const { x, y, z, offset, corners } of planes)
      for (const v of corners) {
        if (v < columns) continue;
        const i: number = 3 * v;
        const gap: number = x * p[i]! + y * p[i + 1]! + z * p[i + 2]! - offset;
        if (gap >= margin) continue;
        const push: number = margin - gap;
        p[i]! += x * push;
        p[i + 1]! += y * push;
        p[i + 2]! += z * push;
      }
    let restart: number = 0;
    for (let i: number = 3 * columns; i < p.length; ++i)
      restart +=
        degree[Math.floor(i / 3)]! * (trial[i]! -
        p[i]!) * (p[i]! -
        last[i]!);
    const next: number = restart > 0 ? 1 : (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    const momentum: number = restart > 0 ? 0 : (t - 1) / next;
    for (let i: number = 3 * columns; i < p.length; ++i)
      trial[i] = p[i]! + momentum * (p[i]! - last[i]!);
    last.set(p);
    t = next;
  }
}
