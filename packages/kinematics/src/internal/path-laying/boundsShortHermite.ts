import { AutoMovieGeometryMath } from "@automovie/geometry";

type Range = readonly [number, number];

/**
 * Compare a stored quadratic with the requested Hermite cubic, including
 * rounding of the clock and the polynomial reader. Subdivision by the cubic
 * blossom gives the four Bernstein controls on this particular half. Each
 * subtraction encloses an error control, so their hull bounds the entire leg.
 * All operations on bounds round out by one adjacent binary64 number.
 */
export function boundsShortHermite(
  start: number, end: number,
  x: number, u: number, y: number, v: number,
  a: number, b: number, p: number, q: number, r: number,
  allowance: number,
): boolean {
  // Keep the intermediate derivative and the outward products below overflow.
  if (Math.abs(q) > Number.MAX_VALUE / 8 || Math.abs(r) * (b - a) > Number.MAX_VALUE / 8)
    return false;
  const span = difference(end, start);
  if (span[0] <= 0) return false;
  const parameter = (t: number): Range => {
    if (t === start) return [0, 0];
    if (t === end) return [1, 1];
    const d = difference(t, start);
    return [lower(d[0] / span[1]), upper(d[1] / span[0])];
  };
  const left = parameter(a);
  const right = parameter(b);
  const wanted: Range[] = [
    [x, x], add([x, x], third(product(span, [u, u]))),
    add([y, y], third(product(span, [-v, -v]))), [y, y],
  ];
  const h = difference(b, a);
  const step = product(h, [r, r]);
  const placed = add([p, p], product(h, add([q, q], step)));
  const controls: Range[] = [
    [p, p], add([p, p], third(product(h, [q, q]))),
    add(placed, third(product(h, add([-q, -q], product([-2, -2], step))))), placed,
  ];
  // For each rounded operation use one full relative spacing plus one
  // subnormal step. Propagate the clock error through both products.
  const time = h[1];
  const dt = rounding(time);
  const rh = upper(Math.abs(r) * upper(time + dt));
  const dr = upper(upper(Math.abs(r) * dt) + rounding(rh));
  const speed = upper(upper(Math.abs(q) + rh) + dr);
  const dq = upper(dr + rounding(speed));
  const travel = upper(upper(time + dt) * upper(speed + dq));
  const dx = upper(upper(upper(dt * upper(speed + dq)) + upper(time * dq)) + rounding(travel));
  const reading = upper(dx + rounding(upper(Math.abs(p) + upper(travel + dx))));
  if (reading > allowance) return false;
  for (let i = 0; i <= 3; ++i) {
    let row = wanted;
    for (let j = 0; j < 3; ++j) {
      const t = j < i ? right : left;
      const back: Range = [lower(1 - t[1]), upper(1 - t[0])];
      row = row.slice(1).map((next, k) => add(product(back, row[k]!), product(t, next)));
    }
    const [low, high] = controls[i]!;
    const miss = upper(Math.max(high - row[0]![0], row[0]![1] - low));
    if (upper(miss + reading) > allowance) return false;
  }
  return true;
}

function rounding(size: number): number {
  return upper(upper(size * Number.EPSILON) + Number.MIN_VALUE);
}

function lower(value: number): number {
  return value <= -Number.MAX_VALUE ? -Infinity : AutoMovieGeometryMath.adjacentFloat64(value, false);
}

function upper(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : AutoMovieGeometryMath.adjacentFloat64(value, true);
}

function difference(a: number, b: number): Range {
  return [lower(a - b), upper(a - b)];
}

function third([a, b]: Range): Range {
  return [lower(a / 3), upper(b / 3)];
}

function add(a: Range, b: Range): Range {
  return [lower(a[0] + b[0]), upper(a[1] + b[1])];
}

function product([a, b]: Range, [c, d]: Range): Range {
  return [
    lower(Math.min(a * c, a * d, b * c, b * d)),
    upper(Math.max(a * c, a * d, b * c, b * d)),
  ];
}
