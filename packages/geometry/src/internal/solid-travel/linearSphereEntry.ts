import { adjacentFloat64 } from "../binary64/binary64Operations";
import {
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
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
  const limit: IMotionKeyFraction = addMotionKeyFractions(radii, toMotionKeyFraction(margin));
  const limit2: IMotionKeyFraction = multiplyMotionKeyFractions(limit, limit);
  const epoch: IMotionKeyFraction = toMotionKeyFraction(start);
  const duration: IMotionKeyFraction = subtractMotionKeyFractions(toMotionKeyFraction(end), epoch);
  const seconds = (phase: IMotionKeyFraction): IMotionKeyFraction =>
    addMotionKeyFractions(epoch, multiplyMotionKeyFractions(duration, phase));
  const cuts: IMotionKeyFraction[] = [MOTION_KEY_ZERO, MOTION_KEY_ONE];
  if (extents !== null) {
    for (let i: number = 0; i < 3; ++i) {
      const v: IMotionKeyFraction = motion[i]!;
      const extent: IMotionKeyFraction = extents[i]!;
      if (v.numerator === 0n || extent.numerator === 0n) continue;
      for (const face of [extent, scaleMotionKeyFraction(extent, -1n)]) {
        const cut: IMotionKeyFraction = divideMotionKeyFractions(subtractMotionKeyFractions(face, position[i]!), v);
        if (cut.numerator > 0n && cut.numerator < cut.denominator) cuts.push(cut);
      }
    }
    cuts.sort(compareMotionKeyFractions);
  }
  let entry: ITravelEntry | null = null;
  for (let piece: number = 1; piece < cuts.length; ++piece) {
    const begin: IMotionKeyFraction = cuts[piece - 1]!;
    const finish: IMotionKeyFraction = cuts[piece]!;
    if (compareMotionKeyFractions(begin, finish) === 0) continue;
    const mid: IMotionKeyFraction = scaleMotionKeyFraction(addMotionKeyFractions(begin, finish), 1n, 2n);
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
        const x: IMotionKeyFraction = addMotionKeyFractions(p, multiplyMotionKeyFractions(v, mid));
        const face: IMotionKeyFraction = x.numerator < 0n ? scaleMotionKeyFraction(extent, -1n) : extent;
        if (compareMotionKeyFractions(x.numerator < 0n ? scaleMotionKeyFraction(x, -1n) : x, extent) <= 0) continue;
        p = subtractMotionKeyFractions(p, face);
      }
      if (p.numerator === 0n && v.numerator === 0n) continue;
      ++active;
      axisPoint = p;
      axisMotion = v;
      distance = addMotionKeyFractions(distance, multiplyMotionKeyFractions(p, p));
      approach = subtractMotionKeyFractions(approach, multiplyMotionKeyFractions(p, v));
      speed = addMotionKeyFractions(speed, multiplyMotionKeyFractions(v, v));
    }
    const linear: IMotionKeyFraction = scaleMotionKeyFraction(approach, -2n);
    const squareAt = (u: IMotionKeyFraction): IMotionKeyFraction =>
      addMotionKeyFractions(distance, multiplyMotionKeyFractions(u, addMotionKeyFractions(linear, multiplyMotionKeyFractions(u, speed))));
    const vertex: IMotionKeyFraction = speed.numerator === 0n
      ? begin : divideMotionKeyFractions(approach, speed);
    const closest: IMotionKeyFraction = compareMotionKeyFractions(vertex, begin) <= 0 ? begin
      : compareMotionKeyFractions(vertex, finish) >= 0 ? finish : vertex;
    if (compareMotionKeyFractions(squareAt(closest), limit2) >= 0) continue;
    if (entry === null) {
      const constant: IMotionKeyFraction = subtractMotionKeyFractions(distance, limit2);
      if (begin.numerator === 0n && constant.numerator <= 0n)
        entry = { low: start, high: start, time: null };
      else if (extents && active === 1) {
        // Over the interior of a face, the approach is affine. The
        // incident side is the one opposite the direction of motion.
        const face: IMotionKeyFraction = axisMotion.numerator < 0n ? limit : scaleMotionKeyFraction(limit, -1n);
        const at: IMotionKeyFraction = seconds(divideMotionKeyFractions(subtractMotionKeyFractions(face, axisPoint), axisMotion));
        entry = { low: roundMotionKeyFraction(at, -1), high: roundMotionKeyFraction(at, 1), time: null, centre: at, square: MOTION_KEY_ZERO };
      } else {
        // The first open negative piece contains the lower root. The
        // quadratic on its supporting feature extends to the full pace.
        const depth: IMotionKeyFraction = subtractMotionKeyFractions(multiplyMotionKeyFractions(vertex, approach), constant);
        const roots: ReturnType<typeof encloseUnitPolynomialRoots> =
          encloseUnitPolynomialRoots([constant, linear, speed], start, end, epoch, duration);
        const root: (typeof roots.interior)[number] = roots.interior[0]!;
        entry = {
          low: root.start, high: root.end, time: null,
          centre: seconds(vertex),
          square: multiplyMotionKeyFractions(multiplyMotionKeyFractions(duration, duration), divideMotionKeyFractions(depth, speed)),
        };
      }
    }
    let time: number = Math.max(entry.high, roundMotionKeyFraction(seconds(begin), 1));
    const last: number = roundMotionKeyFraction(seconds(finish), -1);
    if (time > last) continue;
    const grid: ReturnType<typeof binary64TimeGrid> = binary64TimeGrid();
    // A negative sign alone can still round to the margin. Compare against
    // the exact midpoint to its predecessor, with ties to even.
    const boundary: IMotionKeyFraction = addMotionKeyFractions(radii,
      scaleMotionKeyFraction(addMotionKeyFractions(toMotionKeyFraction(margin), toMotionKeyFraction(adjacentFloat64(margin, false))), 1n, 2n));
    const target: IMotionKeyFraction = multiplyMotionKeyFractions(boundary, boundary);
    const odd: boolean = (grid.index(margin) & 1n) !== 0n;
    const phase = (t: number): IMotionKeyFraction =>
      t === start ? MOTION_KEY_ZERO : divideMotionKeyFractions(subtractMotionKeyFractions(toMotionKeyFraction(t), epoch), duration);
    const witness = (t: number): IMotionKeyFraction | null => {
      const square: IMotionKeyFraction = squareAt(phase(t));
      const sign: number = compareMotionKeyFractions(square, target);
      return sign < 0 || (sign === 0 && odd) ? square : null;
    };
    let square: IMotionKeyFraction | null = witness(time);
    if (square === null && time < last) {
      time = adjacentFloat64(time, true);
      square = witness(time);
    }
    if (square === null && time < last) {
      let left: bigint = grid.index(time);
      let right: bigint = grid.index(Math.min(last, roundMotionKeyFraction(seconds(closest))));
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
        const x: IMotionKeyFraction = addMotionKeyFractions(position[i]!, multiplyMotionKeyFractions(u, motion[i]!));
        const toFace: IMotionKeyFraction = subtractMotionKeyFractions(extent, x.numerator < 0n ? scaleMotionKeyFraction(x, -1n) : x);
        if (!depth || compareMotionKeyFractions(toFace, depth) < 0) depth = toFace;
      }
      gap = roundMotionKeyFraction(scaleMotionKeyFraction(addMotionKeyFractions(depth!, radii), -1n));
    }
    return gap > -Infinity && gap < margin ? { ...entry, time, gap } : entry;
  }
  return entry;
}
