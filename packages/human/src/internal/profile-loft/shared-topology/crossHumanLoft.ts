import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sameHumanLoftPlacement } from "./sameHumanLoftPlacement";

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
  projection?: AutoMovieGeometryLoftAssembly.IProjection & { readonly continuation?: number },
  owner?: string,
  lining?: ReadonlySet<string>,
  participants?: ReadonlySet<string>,
  namedLining: boolean = true,
): {
  readonly point: AutoMovieVector3Tuple;
  readonly reading: ReturnType<IField>;
  readonly resolved: boolean;
  /** Orientation of an unambiguous ordered exit witnessed on the final owner. */
  readonly cut?: boolean;
  readonly placement?: string;
} {
  const [x, y, z] = origin;
  const [dx, dy, dz] = axis;
  const at = (u: number): AutoMovieVector3Tuple => u === 0 ? origin : [x + u * dx, y + u * dy, z + u * dz];
  // An exterior guide uses its incident interval. A guide on a named
  // lining already identifies a material side. Locate that wall before
  // bracketing it, even if the seed fell across a nearer outer sheet.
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
    const assigned = namedLining && inner && wall.part === owner;
    if (!assigned && ((previous && previous.t > 0) || (next && next.t < 0))) continue;
    const known = walls[selected];
    if (known && namedLining && inner && (known.part === owner) !== assigned) {
      if (assigned) selected = i;
      continue;
    }
    if (!known || Math.abs(wall.t) < Math.abs(known.t) ||
        (Math.abs(wall.t) === Math.abs(known.t) && wall.part === owner && known.part !== owner))
      selected = i;
  }
  // An unbalanced section can omit both sides of a narrow opening.
  // Keep its known entries as stops but never jump to a distant exit
  // unless both incident rulings support it. A nominated wall already
  // at the origin still bounds the search by its own neighbours.
  const chosen = !projection?.ambiguous || projection.continuation !== undefined || walls[selected]?.t === 0
    ? walls[selected] : undefined;
  const seed: number = chosen?.t ?? 0;
  if (chosen) {
    lower = -reach;
    upper = reach;
    if (selected > 0) lower = Math.max(lower, (walls[selected - 1]!.t + seed) / 2);
    if (selected + 1 < walls.length) upper = Math.min(upper, (walls[selected + 1]!.t + seed) / 2);
  }
  // Negative occurrences own the inside of an opening. An obscured
  // cutter may hand off to another cutter, never to the outer shell.
  const belongs = (hit: ReturnType<IField>): boolean =>
    local(hit.part) && (!inner || hit.part === owner ||
      (chosen?.cut === true && hit.part === chosen.part && liningChart(hit.part)));
  const outward = (hit: ReturnType<IField>): number =>
    hit.normal[0] * dx + hit.normal[1] * dy + hit.normal[2] * dz;
  const crossing = (u: number, hit: ReturnType<IField>): boolean => {
    const slope: number = outward(hit);
    if (slope <= 0 || !belongs(hit) || Math.abs(hit.distance) > tolerance * slope) return false;
    // A matching exact unrounded exit is already an oriented witness.
    // A rounded distance is only a predictor. Geometry normalizes the
    // field gradient, whose magnitude can fall below one in a blend.
    if (hit.distance === 0 && chosen && !projection?.ambiguous && !chosen.cut && !inner &&
        sameHumanLoftPlacement(chosen, hit) && !lining?.has(hit.part) && u === chosen.t) return true;
    // A singular section, rounded bridge or cavity requires a genuine
    // material-to-air transition on this line. Test inside the adjacent
    // entries even when the opening is thinner than the error budget.
    const a: number = Math.max(lower, u - tolerance);
    const b: number = Math.min(upper, u + tolerance);
    if (a >= b) return false;
    const left: ReturnType<IField> = hit.distance < 0 || a === u ? hit : field(at(a));
    const right: ReturnType<IField> = hit.distance > 0 || b === u ? hit : field(at(b));
    if (left.distance > 0 || right.distance < 0 || left.distance >= right.distance) return false;
    // A zero on a grazing wall has no material on one side. Only a
    // displacement bound may truncate a witness at the root itself.
    return (left.distance < 0 || a === u) && (right.distance > 0 || b === u);
  };
  let t: number = seed;
  let point: AutoMovieVector3Tuple = at(t);
  let reading: ReturnType<IField> = field(point);
  const initial: ReturnType<IField> = reading;
  const accepted = (point: AutoMovieVector3Tuple, reading: ReturnType<IField>) => ({
    point, reading, resolved: true,
    ...(chosen && !projection?.ambiguous && sameHumanLoftPlacement(chosen, reading) && {
      cut: chosen.cut,
      ...("placement" in chosen && typeof chosen.placement === "string" && { placement: chosen.placement }),
    }),
  });
  if (lower > seed || upper < seed || (dx === 0 && dy === 0 && dz === 0))
    return { point: origin, reading: seed === 0 ? initial : field(origin), resolved: false };
  // A residual is only a predictor for the next step. Keep both signs
  // and bisect when the tangent extrapolation would leave the bracket.
  let low: number = -Infinity;
  let high: number = Infinity;
  if (crossing(t, reading)) return accepted(point, reading);
  // The ordered hard interval protects Newton against a jump through
  // the opposite side of a slot. With no reliable interval walk from
  // the seed to the first signed transition before accelerating.
  const isolated: boolean = chosen !== undefined && !projection?.ambiguous;
  for (let i: number = 0; isolated && i < 24; ++i) {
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
    if (crossing(t, reading)) return accepted(point, reading);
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
        const sample: AutoMovieVector3Tuple = at(end);
        const after: ReturnType<IField> = field(sample);
        const left = sign < 0 ? after : before;
        const right = sign < 0 ? before : after;
        if (left.distance <= 0 && right.distance >= 0 && left.distance < right.distance) {
          if (crossing(end, after)) return accepted(sample, after);
          low = Math.min(start, end);
          high = Math.max(start, end);
          for (let j: number = 0; j < 53; ++j) {
            t = (low + high) / 2;
            if (t === low || t === high) break;
            point = at(t);
            reading = field(point);
            if (crossing(t, reading)) return accepted(point, reading);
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
  // A small unsigned residual does not authorize a change of sheet.
  // Retain the last constrained point and report its actual error.
  return { point: origin, reading: seed === 0 ? initial : field(origin), resolved: false };
}
