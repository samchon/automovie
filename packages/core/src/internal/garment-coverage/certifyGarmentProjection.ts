import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";

/**
 * Decide whether a residual polygon is a rounding artifact. All projected
 * inputs share one dyadic grid. Intersect pairs of the original lines in
 * homogeneous coordinates, so two copies of a seam have identical signs
 * regardless of the order in which the surrounding charts were clipped.
 */
export function certifyGarmentProjection(
  patch: number[][],
  panels: number[][][],
  minimum: number,
  maximum: number,
  budget: number,
): boolean {
  if (!panels.length) return false;
  const values = [minimum, maximum, ...patch.flat()];
  for (const panel of panels) for (const p of panel) values.push(...p);
  if (!values.every(Number.isFinite)) return false;
  const grid = finiteBinary64Grid(values);
  const points: Triple[] = patch.map((_, i) => [
    grid[2 + 2 * i]!,
    grid[3 + 2 * i]!,
    1n,
  ]);
  let gaps = [
    points.map((point, i) => ({
      point,
      incoming: cross(points[(i + 2) % 3]!, point),
    })),
  ];
  for (let j: number = 8; j < grid.length; j += 9) {
    const a: Triple = [grid[j]!, grid[j + 1]!, 1n];
    const b: Triple = [grid[j + 3]!, grid[j + 4]!, 1n];
    const c: Triple = [grid[j + 6]!, grid[j + 7]!, 1n];
    const ab = cross(a, b);
    if (dot(ab, c) <= 0n) continue;
    const bc = cross(b, c);
    const ca = cross(c, a);
    // The three directed line values are unnormalized barycentric
    // weights. Their positive sum is twice the projected area.
    function height(z: bigint): Triple {
      const line: Triple = [0n, 0n, 0n];
      for (let i: number = 0; i < 3; ++i)
        line[i] =
          (grid[j + 2]! -
          z) * bc[i]! + (grid[j + 5]! -
          z) * ca[i]! + (grid[j + 8]! -
          z) * ab[i]!;
      return line;
    }
    const above = height(grid[0]!);
    const below = negate(height(grid[1]!));
    const remaining: ICorner[][] = [];
    for (const gap of gaps) {
      let inside = gap;
      for (const line of [ab, bc, ca, above, below]) {
        if (!inside.some(({ point }) => dot(line, point) < 0n)) continue;
        const outside = clip(inside, negate(line));
        if (hasArea(outside)) {
          if (remaining.length === budget) return false;
          remaining.push(outside);
        }
        inside = clip(inside, line);
        if (!hasArea(inside)) break;
      }
    }
    if (!remaining.length) return true;
    gaps = remaining;
  }
  return false;
}

type Triple = [bigint, bigint, bigint];

interface ICorner {
  point: Triple;
  /** Supporting line of the edge ending at this vertex. */
  incoming: Triple;
}

function dot(a: Triple, b: Triple): bigint {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function negate(a: Triple): Triple {
  return [-a[0], -a[1], -a[2]];
}

function cross(a: Triple, b: Triple): Triple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function clip(polygon: ICorner[], line: Triple): ICorner[] {
  const out: ICorner[] = [];
  let from = dot(line, polygon[polygon.length - 1]!.point);
  for (const corner of polygon) {
    const to = dot(line, corner.point);
    if ((from > 0n && to < 0n) || (from < 0n && to > 0n)) {
      const cut = cross(corner.incoming, line);
      out.push({
        point: cut[2] < 0n ? negate(cut) : cut,
        incoming: from < 0n ? line : corner.incoming,
      });
    }
    if (to >= 0n)
      out.push(to === 0n && from < 0n ? { point: corner.point, incoming: line } : corner);
    from = to;
  }
  return out;
}

function hasArea(polygon: ICorner[]): boolean {
  if (polygon.length < 3) return false;
  for (let i: number = 1; i < polygon.length; ++i) {
    const line = cross(polygon[0]!.point, polygon[i]!.point);
    if (line[0] || line[1])
      return polygon.some(({ point }) => dot(line, point) !== 0n);
  }
  return false;
}
