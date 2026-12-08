import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The least plan (XZ) distance from segment a-b to any edge of a closed ring,
 * zero when they cross. Used to check that a planned route keeps its radius off
 * floor, hole, flight and obstacle edges, independently of the planner.
 */
export function planRingClearance(
  ring: readonly IAutoMovieVector3[],
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  let least: number = Infinity;
  for (let index: number = 0; index < ring.length; ++index) {
    const c: IAutoMovieVector3 = ring[index]!;
    const d: IAutoMovieVector3 = ring[(index + 1) % ring.length]!;
    if (crosses(a, b, c, d)) return 0;
    least = Math.min(
      least,
      pointSegment(a, c, d),
      pointSegment(b, c, d),
      pointSegment(c, a, b),
      pointSegment(d, a, b),
    );
  }
  return least;
}

function pointSegment(
  p: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const dx: number = b.x - a.x;
  const dz: number = b.z - a.z;
  const span: number = dx * dx + dz * dz;
  const t: number =
    span === 0
      ? 0
      : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / span));
  return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz));
}

function crosses(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
  d: IAutoMovieVector3,
): boolean {
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/*
 * Twice the signed area of triangle p, q, r in plan.
 */
function side(
  p: IAutoMovieVector3,
  q: IAutoMovieVector3,
  r: IAutoMovieVector3,
): number {
  return (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
}
