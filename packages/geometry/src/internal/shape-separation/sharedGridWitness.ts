type Point = readonly [bigint, bigint, bigint];
type UV = readonly [bigint, bigint];

/**
 * Intersect both support features in a common tangent chart. Each surface
 * supplies its own plane height. No rounded world gap enters either witness.
 */
export function sharedGridWitness(
  left: readonly Point[],
  right: readonly Point[],
  axis: Point,
  high: bigint,
  low: bigint,
): { first: bigint[]; second: bigint[]; divisor: bigint; several: boolean } | undefined {
  const k = axis.findIndex((v) => v !== 0n);
  if (k < 0) return undefined;
  const i = (k + 1) % 3, j = (k + 2) % 3;
  const a = axis[i]!, b = axis[j]!, c = axis[k]!;
  function feature(points: readonly Point[], height: bigint): UV[] {
    const projected: UV[] = [];
    for (const p of points)
      if (p[i]! * a + p[j]! * b + p[k]! * c === height)
        projected.push([c * p[i]! - a * p[k]!, c * p[j]! - b * p[k]!]);
    return hull(projected);
  }
  const one = feature(left, high), two = feature(right, low);
  const candidates: Point[] = [];
  for (const p of one) if (inside(p, two)) candidates.push([...p, 1n]);
  for (const p of two) if (inside(p, one)) candidates.push([...p, 1n]);
  // A convex intersection vertex is an included original corner or a
  // crossing of two edges. Endpoint and collinear ties were included above.
  const secondChains = chains(two);
  for (const lower of chains(one))
    for (const upper of secondChains) {
      let begin = 0;
      for (let u = 1; u < lower.length; ++u) {
        const p = lower[u - 1]!, q = lower[u]!;
        // Convex chains advance monotonically in the first coordinate.
        // Keep equal endpoints so vertical edges can cross the other chain.
        while (begin + 1 < upper.length && upper[begin + 1]![0] < p[0]) ++begin;
        for (let v = begin; v + 1 < upper.length && upper[v]![0] <= q[0]; ++v) {
          const r = upper[v]!, s = upper[v + 1]!;
          const x = side(r, s, p), y = side(r, s, q);
          if (!opposed(x, y) || !opposed(side(p, q, r), side(p, q, s))) continue;
          const sign = x > 0n ? 1n : -1n;
          candidates.push([
            sign * (x * q[0] - y * p[0]),
            sign * (x * q[1] - y * p[1]),
            sign * (x - y),
          ]);
        }
      }
    }
  if (!candidates.length) return undefined;
  let unit = 1n;
  for (const [, , d] of candidates) {
    let x = unit, y = d;
    while (y) [x, y] = [y, x % y];
    unit = unit / x * d;
  }
  const polygon = hull(candidates.map(([x, y, d]): UV => [x * (unit / d), y * (unit / d)]));
  let x = 0n, y = 0n, weight = 0n;
  if (polygon.length <= 2) {
    for (const [u, v] of polygon) {
      x += u;
      y += v;
      ++weight;
    }
  } else {
    const origin = polygon[0]!;
    for (let n = 2; n < polygon.length; ++n) {
      const p = polygon[n - 1]!, q = polygon[n]!;
      const area = side(origin, p, q);
      weight += 3n * area;
      x += (origin[0] + p[0] + q[0]) * area;
      y += (origin[1] + p[1] + q[1]) * area;
    }
  }
  const base = weight * unit;
  const norm = a * a + b * b + c * c;
  const sign = c < 0n ? -1n : 1n;
  const divisor = sign * c * norm * base;
  function lift(height: bigint): bigint[] {
    const z = c * height * base - a * x - b * y;
    const p: bigint[] = [];
    p[k] = sign * c * z;
    p[i] = sign * (norm * x + a * z);
    p[j] = sign * (norm * y + b * z);
    return p;
  }
  const first = lift(high), second = lift(low);
  // Projection and the area fan can introduce large common powers of two.
  // Cancel common factors before sharing the divisor with the gap square.
  let common = divisor;
  for (const coordinate of [...first, ...second]) {
    if (common === 1n) break;
    let remainder = coordinate < 0n ? -coordinate : coordinate;
    while (remainder) [common, remainder] = [remainder, common % remainder];
  }
  return {
    first: first.map((value) => value / common),
    second: second.map((value) => value / common),
    divisor: divisor / common,
    several: polygon.length > 1,
  };
}

function side(a: UV, b: UV, p: UV): bigint {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function opposed(a: bigint, b: bigint): boolean {
  return a > 0n ? b < 0n : a < 0n && b > 0n;
}

/** The monotone hull starts at the lexicographically first point. */
function chains(points: UV[]): UV[][] {
  if (points.length < 2) return [];
  if (points.length === 2) return [points];
  let last = 1;
  while (last + 1 < points.length) {
    const a = points[last]!, b = points[last + 1]!;
    if (b[0] < a[0] || (a[0] === b[0] && b[1] < a[1])) break;
    ++last;
  }
  return [points.slice(0, last + 1), [points[0]!, ...points.slice(last).reverse()]];
}

function inside(p: UV, boundary: UV[]): boolean {
  if (boundary.length === 1)
    return boundary[0]![0] === p[0] && boundary[0]![1] === p[1];
  if (boundary.length === 2) {
    const a = boundary[0]!, b = boundary[1]!;
    return side(a, b, p) === 0n && (p[0] - a[0]) * (p[0] - b[0]) <= 0n &&
      (p[1] - a[1]) * (p[1] - b[1]) <= 0n;
  }
  if (!boundary.length) return false;
  // Locate the containing sector of the convex fan from the first vertex.
  const origin = boundary[0]!;
  let low = 1, high = boundary.length - 1;
  if (side(origin, boundary[low]!, p) < 0n || side(origin, boundary[high]!, p) > 0n)
    return false;
  while (high - low > 1) {
    const mid = (low + high) >>> 1;
    if (side(origin, boundary[mid]!, p) >= 0n) low = mid;
    else high = mid;
  }
  return side(boundary[low]!, boundary[high]!, p) >= 0n;
}

function hull(points: UV[]): UV[] {
  points.sort(([x, y], [u, v]) => x < u ? -1 : x > u ? 1 : y < v ? -1 : y > v ? 1 : 0);
  const unique = points.filter(([x, y], i) =>
    i === 0 || points[i - 1]![0] !== x || points[i - 1]![1] !== y);
  if (unique.length <= 2) return unique;
  function chain(row: UV[]): UV[] {
    const result: UV[] = [];
    for (const p of row) {
      while (result.length >= 2 && side(result.at(-2)!, result.at(-1)!, p) <= 0n)
        result.pop();
      result.push(p);
    }
    result.pop();
    return result;
  }
  return [...chain(unique), ...chain(unique.reverse())];
}
