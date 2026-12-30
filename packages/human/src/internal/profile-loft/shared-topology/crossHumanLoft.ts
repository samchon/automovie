import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type IField = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField>;

/**
 * Intersect an oriented fibre of the anatomical net with the composed skin.
 *
 * Work in the original millimetres. A negative reading is material, a
 * positive one is air, including the interior of a cut. Keep both bounds
 * on the same fibre. A root on the opposite wall has the wrong derivative.
 * The normal of the drawing fixes the coordinate, while each derivative
 * comes from the actual union or difference at the current abscissa.
 */
export function crossHumanLoft(
  field: IField,
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  reach: number,
  tolerance: number,
  projection?: AutoMovieGeometryLoftAssembly.IProjection,
  owner?: string,
  lining?: ReadonlySet<string>,
  participants?: ReadonlySet<string>,
): {
  readonly point: AutoMovieVector3Tuple;
  readonly reading: ReturnType<IField>;
  readonly resolved: boolean;
} {
  const [x, y, z] = origin;
  const [dx, dy, dz] = axis;
  const at = (u: number): AutoMovieVector3Tuple => u === 0 ? origin : [x + u * dx, y + u * dy, z + u * dz];
  // The nearest entries bracket exactly one outward wall. Travelling
  // through an entry to a closer exit would cross the opposite skin.
  const walls = projection?.boundaries ?? [];
  const inner: boolean = owner !== undefined && lining?.has(owner) === true;
  const local = (part: string): boolean => !participants || participants.has(part);
  const liningChart = (part: string): boolean =>
    part === owner || (participants?.has(part) === true && lining?.has(part) === true);
  let lower: number = -reach;
  let upper: number = reach;
  let selected: number = -1;
  for (let i: number = 0; i < walls.length; ++i) {
    const wall = walls[i]!;
    if (!wall.exit) {
      if (wall.t < 0) lower = Math.max(lower, wall.t);
      else upper = Math.min(upper, wall.t);
      continue;
    }
    if (Math.abs(wall.t) > reach || !local(wall.part) || (inner && (!wall.cut || !liningChart(wall.part)))) continue;
    const previous = walls[i - 1];
    const next = walls[i + 1];
    if ((previous && previous.t > 0) || (next && next.t < 0)) continue;
    const known = walls[selected];
    if (!known || Math.abs(wall.t) < Math.abs(known.t) ||
        (Math.abs(wall.t) === Math.abs(known.t) && wall.part === owner && known.part !== owner))
      selected = i;
  }
  const chosen = walls[selected];
  const seed: number = chosen?.t ?? 0;
  if (chosen) {
    if (selected > 0) lower = Math.max(lower, (walls[selected - 1]!.t + seed) / 2);
    if (selected + 1 < walls.length) upper = Math.min(upper, (walls[selected + 1]!.t + seed) / 2);
  }
  // Negative occurrences own the inside of an opening. An obscured
  // cutter may hand off to another cutter, never to the outer shell.
  const belongs = (hit: ReturnType<IField>): boolean =>
    local(hit.part) && (!inner || liningChart(hit.part));
  const outward = (hit: ReturnType<IField>): number =>
    hit.normal[0] * dx + hit.normal[1] * dy + hit.normal[2] * dz;
  const crossing = (u: number, hit: ReturnType<IField>): boolean => {
    const slope: number = outward(hit);
    if (slope <= 0 || !belongs(hit) || Math.abs(hit.distance) > tolerance * slope) return false;
    if (!projection || (chosen && !projection.ambiguous && !chosen.cut && !inner)) return true;
    // A singular section, rounded bridge or cavity requires a genuine
    // material-to-air transition on this line. Test inside the adjacent
    // entries even when the opening is thinner than the error budget.
    const a: number = Math.max(lower, u - tolerance);
    const b: number = Math.min(upper, u + tolerance);
    if (a === b) return false;
    const left = a === u ? hit : field(at(a));
    const right = b === u ? hit : field(at(b));
    return left.distance <= 0 && right.distance >= 0 && left.distance < right.distance;
  };
  let t: number = seed;
  let point: AutoMovieVector3Tuple = at(t);
  let reading: ReturnType<IField> = field(point);
  const initial: ReturnType<IField> = reading;
  let best: ReturnType<IField> = reading;
  let target: AutoMovieVector3Tuple = point;
  const improve = (): void => {
    if (belongs(reading) && outward(reading) > 0 &&
        (!belongs(best) || outward(best) <= 0 || Math.abs(reading.distance) < Math.abs(best.distance))) {
      target = point;
      best = reading;
    }
  };
  if (lower > seed || upper < seed || (dx === 0 && dy === 0 && dz === 0))
    return { point: origin, reading: seed === 0 ? initial : field(origin), resolved: false };
  // A residual is only a predictor for the next step. Keep both signs
  // and bisect when the tangent extrapolation would leave the bracket.
  let low: number = -Infinity;
  let high: number = Infinity;
  for (let i: number = 0; i < 24; ++i) {
    if (crossing(t, reading)) return { point, reading, resolved: true };
    improve();
    const distance: number = reading.distance;
    if (Math.abs(distance) === Infinity || distance === 0) break;
    if (distance < 0) low = t;
    else high = t;
    let next: number = t - distance / Math.max(0.5, outward(reading));
    if (next <= low || next >= high) next = (low + high) / 2;
    next = Math.min(upper, Math.max(lower, next));
    if (next === t || Math.abs(next) === Infinity) break;
    t = next;
    point = at(t);
    reading = field(point);
  }
  // Isolate narrow passages on either side of the seed. A single
  // widening step can straddle *both* sides of a slit. Bound each step
  // by the previous signed clearance, down to the drawing tolerance.
  if (tolerance > 0 && reach > 0 && reach < Infinity) {
    for (const sign of (initial.distance > 0 ? [-1, 1] : [1, -1])) {
      const limit: number = sign < 0 ? lower : upper;
      let start: number = seed;
      let before: ReturnType<IField> = initial;
      // At most one sample per tolerance interval plus the endpoint.
      const steps: number = Math.ceil(Math.abs(limit - start) / tolerance) + 1;
      for (let i: number = 0; i < steps && start !== limit; ++i) {
        const step: number = Math.max(tolerance, Math.abs(before.distance));
        const end: number = step >= Math.abs(limit - start) ? limit : start + sign * step;
        if (end === start) break;
        const after = field(at(end));
        const left = sign < 0 ? after : before;
        const right = sign < 0 ? before : after;
        if (left.distance <= 0 && right.distance >= 0 && left.distance < right.distance) {
          low = Math.min(start, end);
          high = Math.max(start, end);
          for (let j: number = 0; j < 53; ++j) {
            t = (low + high) / 2;
            if (t === low || t === high) break;
            point = at(t);
            reading = field(point);
            if (crossing(t, reading)) return { point, reading, resolved: true };
            improve();
            if (reading.distance < 0) low = t;
            else high = t;
          }
          // A passage that failed its orientation or chart test must
          // never give way to the following wall of the same fibre.
          break;
        }
        if (left.distance > 0 && right.distance < 0) break;
        start = end;
        before = after;
      }
    }
  }
  if (!belongs(best) || outward(best) <= 0)
    return { point: origin, reading: seed === 0 ? initial : field(origin), resolved: false };
  return { point: target, reading: best, resolved: false };
}
