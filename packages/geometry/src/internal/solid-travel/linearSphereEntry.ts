import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  roundMotionKeyFraction as round,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import {
  binary64TimeGrid,
  encloseUnitPolynomialRoots,
} from "../exact-polynomials/solveUnitPolynomialRoots";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITraveller } from "./ITraveller";
import { linearPointTrack } from "./linearPointTrack";
import { roundedSphereGap } from "./roundedSphereGap";

/**
 * Isolate a sphere's strict entry over one common pace.
 *
 * Distance to a point, segment or box is convex along a line. Between
 * successive face crossings its square is quadratic. Keep the exact
 * entry separate from the earliest tick that reports a strict gap.
 * Undefined leaves a turning offset or another shape to the surface walk.
 */
export function linearSphereEntry(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  start: number,
  end: number,
  margin: number,
): ITravelEntry | null | undefined {
  const track: ReturnType<typeof linearPointTrack> =
    linearPointTrack(first, own, second, other, start, end);
  if (track === null) return undefined;
  const { position, motion, extents, radii } = track;
  const limit: IMotionKeyFraction = add(radii, fraction(margin));
  const limit2: IMotionKeyFraction = multiply(limit, limit);
  const epoch: IMotionKeyFraction = fraction(start);
  const duration: IMotionKeyFraction = subtract(fraction(end), epoch);
  const seconds = (phase: IMotionKeyFraction): IMotionKeyFraction =>
    add(epoch, multiply(duration, phase));
  const cuts: IMotionKeyFraction[] = [MOTION_KEY_ZERO, MOTION_KEY_ONE];
  if (extents !== null) {
    for (let i: number = 0; i < 3; ++i) {
      const v: IMotionKeyFraction = motion[i]!;
      const extent: IMotionKeyFraction = extents[i]!;
      if (v.numerator === 0n || extent.numerator === 0n) continue;
      for (const face of [extent, scale(extent, -1n)]) {
        const cut: IMotionKeyFraction = divide(subtract(face, position[i]!), v);
        if (cut.numerator > 0n && cut.numerator < cut.denominator) cuts.push(cut);
      }
    }
    cuts.sort(compare);
  }
  let entry: ITravelEntry | null = null;
  for (let piece: number = 1; piece < cuts.length; ++piece) {
    const begin: IMotionKeyFraction = cuts[piece - 1]!;
    const finish: IMotionKeyFraction = cuts[piece]!;
    if (compare(begin, finish) === 0) continue;
    const mid: IMotionKeyFraction = scale(add(begin, finish), 1n, 2n);
    let distance: IMotionKeyFraction = MOTION_KEY_ZERO;
    let approach: IMotionKeyFraction = MOTION_KEY_ZERO;
    let speed: IMotionKeyFraction = MOTION_KEY_ZERO;
    let active: number = 0;
    let axisPoint: IMotionKeyFraction = MOTION_KEY_ZERO;
    let axisMotion: IMotionKeyFraction = MOTION_KEY_ZERO;
    for (let i: number = 0; i < 3; ++i) {
      let p: IMotionKeyFraction = position[i]!;
      const v: IMotionKeyFraction = motion[i]!;
      const extent: IMotionKeyFraction | undefined = extents?.[i];
      if (extent && extent.numerator > 0n) {
        const x: IMotionKeyFraction = add(p, multiply(v, mid));
        const face: IMotionKeyFraction = x.numerator < 0n ? scale(extent, -1n) : extent;
        if (compare(x.numerator < 0n ? scale(x, -1n) : x, extent) <= 0) continue;
        p = subtract(p, face);
      }
      if (p.numerator === 0n && v.numerator === 0n) continue;
      ++active;
      axisPoint = p;
      axisMotion = v;
      distance = add(distance, multiply(p, p));
      approach = subtract(approach, multiply(p, v));
      speed = add(speed, multiply(v, v));
    }
    const linear: IMotionKeyFraction = scale(approach, -2n);
    const squareAt = (u: IMotionKeyFraction): IMotionKeyFraction =>
      add(distance, multiply(u, add(linear, multiply(u, speed))));
    const vertex: IMotionKeyFraction = speed.numerator === 0n
      ? begin : divide(approach, speed);
    const closest: IMotionKeyFraction = compare(vertex, begin) <= 0 ? begin
      : compare(vertex, finish) >= 0 ? finish : vertex;
    if (compare(squareAt(closest), limit2) >= 0) continue;
    if (entry === null) {
      const constant: IMotionKeyFraction = subtract(distance, limit2);
      if (begin.numerator === 0n && constant.numerator <= 0n)
        entry = { low: start, high: start, time: null };
      else if (extents && active === 1) {
        // Over the interior of a face, the approach is affine. The
        // incident side is the one opposite the direction of motion.
        const face: IMotionKeyFraction = axisMotion.numerator < 0n ? limit : scale(limit, -1n);
        const at: IMotionKeyFraction = seconds(divide(subtract(face, axisPoint), axisMotion));
        entry = { low: round(at, -1), high: round(at, 1), time: null, centre: at, square: MOTION_KEY_ZERO };
      } else {
        // The first open negative piece contains the lower root. The
        // quadratic on its supporting feature extends to the full pace.
        const depth: IMotionKeyFraction = subtract(multiply(vertex, approach), constant);
        const roots: ReturnType<typeof encloseUnitPolynomialRoots> =
          encloseUnitPolynomialRoots([constant, linear, speed], start, end, epoch, duration);
        const root: (typeof roots.interior)[number] = roots.interior[0]!;
        entry = {
          low: root.start, high: root.end, time: null,
          centre: seconds(vertex),
          square: multiply(multiply(duration, duration), divide(depth, speed)),
        };
      }
    }
    let time: number = Math.max(entry.high, round(seconds(begin), 1));
    const last: number = round(seconds(finish), -1);
    if (time > last) continue;
    const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
    // A negative sign alone can still round to the margin. Compare against
    // the exact midpoint to its predecessor, with ties to even.
    const boundary: IMotionKeyFraction = add(radii,
      scale(add(fraction(margin), fraction(adjacentFloat64(margin, false))), 1n, 2n));
    const target: IMotionKeyFraction = multiply(boundary, boundary);
    const odd: boolean = (grid.index(margin) & 1n) !== 0n;
    const phase = (t: number): IMotionKeyFraction =>
      t === start ? MOTION_KEY_ZERO : divide(subtract(fraction(t), epoch), duration);
    const witness = (t: number): IMotionKeyFraction | null => {
      const square: IMotionKeyFraction = squareAt(phase(t));
      const sign: number = compare(square, target);
      return sign < 0 || (sign === 0 && odd) ? square : null;
    };
    let square: IMotionKeyFraction | null = witness(time);
    if (square === null && time < last) {
      time = adjacentFloat64(time, true);
      square = witness(time);
    }
    if (square === null && time < last) {
      let left: bigint = grid.index(time);
      let right: bigint = grid.index(Math.min(last, round(seconds(closest))));
      if (right <= left) continue;
      square = witness(grid.time(right));
      if (square === null) continue;
      while (right - left > 1n) {
        const index: bigint = (left + right) >> 1n;
        const sample: IMotionKeyFraction | null = witness(grid.time(index));
        if (sample === null) left = index;
        else {
          right = index;
          square = sample;
        }
      }
      time = grid.time(right);
    }
    if (square === null) continue;
    let gap: number = roundedSphereGap(square, radii);
    if (square.numerator === 0n && extents !== null) {
      // Inside a box the depth includes the distance to its nearest face.
      const u: IMotionKeyFraction = phase(time);
      let depth: IMotionKeyFraction | undefined;
      for (const [i, extent] of extents.entries()) {
        const x: IMotionKeyFraction = add(position[i]!, multiply(u, motion[i]!));
        const toFace: IMotionKeyFraction = subtract(extent, x.numerator < 0n ? scale(x, -1n) : x);
        if (!depth || compare(toFace, depth) < 0) depth = toFace;
      }
      gap = round(scale(add(depth!, radii), -1n));
    }
    return gap > -Infinity && gap < margin ? { ...entry, time, gap } : entry;
  }
  return entry;
}
