import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Maximize half-width times half-depth. Each face edge imposes a half-plane.
 * For each wall at least one separating axis must work, either a wall normal
 * or a rectangle axis. Between intersections the active edge is fixed, so the
 * maximum is at a crossing or the stationary point of the product on the edge.
 */
export function siteCover(
  face: readonly IAutoMovieVector3[], walls: readonly (readonly IAutoMovieVector3[])[],
): IAutoMovieVector3[] {
  type Line = { a: number; b: number };
  const groups: Line[][] = [];
  const lines = new Map<string, Line>();
  let width = 0;
  let depth = 0;
  edges(face);
  for (const wall of walls) {
    const alternatives: Line[] = [];
    edges(wall, alternatives);
    for (const axis of ["x", "z"] as const) {
      let low = Infinity;
      let high = -Infinity;
      for (const p of wall) {
        low = Math.min(low, p[axis]);
        high = Math.max(high, p[axis]);
      }
      const gap = Math.max(low, -high);
      if (gap > 0)
        alternatives.push(line(Number(axis === "x"), Number(axis === "z"), gap));
    }
    if (!alternatives.length)
      throw new RangeError("A wall covers the site centre");
    groups.push(alternatives);
  }
  const all = [...lines.values()];
  for (let i = 0; i < all.length; ++i) {
    const { a, b } = all[i]!;
    if (a && b) consider(0.5 / a, 0.5 / b);
    for (let j = 0; j < i; ++j) {
      const { a: c, b: d } = all[j]!;
      const det = a * d - b * c;
      if (det) consider((d - b) / det, (a - c) / det);
    }
  }
  if (!width || !depth)
    throw new RangeError("No positive clear rectangle about the site");
  return [
    { x: -width, y: 0, z: -depth },
    { x: -width, y: 0, z: depth },
    { x: width, y: 0, z: depth },
    { x: width, y: 0, z: -depth },
  ];

  function edges(
    loop: readonly IAutoMovieVector3[],
    alternatives?: Line[],
  ): void {
    let p = loop.at(-1)!;
    for (const q of loop) {
      const x = q.z - p.z;
      const z = p.x - q.x;
      const offset = x * p.x + z * p.z;
      if (alternatives) {
        if (offset < 0) alternatives.push(line(x, z, -offset));
      } else {
        if (offset <= 0)
          throw new RangeError("The support must contain the site centre");
        groups.push([line(x, z, offset)]);
      }
      p = q;
    }
  }

  function line(x: number, z: number, gap: number): Line {
    const value = { a: Math.abs(x) / gap, b: Math.abs(z) / gap };
    lines.set(`${value.a}/${value.b}`, value);
    return value;
  }

  function consider(x: number, z: number): void {
    // Area product x * z of candidate clear rectangle can overflow to Infinity.
    if (x <= 0 || z <= 0 || x * z === Infinity || x * z <= width * depth)
      return;
    let factor = 1;
    for (const group of groups) {
      let least = Infinity;
      for (const { a, b } of group) least = Math.min(least, a * x + b * z);
      factor = Math.max(factor, least);
      if (x * z <= width * depth * factor * factor) return;
    }
    width = x / factor;
    depth = z / factor;
  }
}
