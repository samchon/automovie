import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { bracketedRootSearch } from "../numeric-search/bracketedSearch/bracketedRootSearch";
import { findIllinoisRoot } from "../numeric-search/findIllinoisRoot";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { quaternionNormalizationDivisor } from "../rotation/quaternionNormalizationDivisor";
import { add, addScaled, dot, length, subtract } from "../vectors/vector3";
import { turnOntoChord } from "./turnOntoChord";

/**
 * Find how strongly a chain of links bends when the place of it that moves the most has gone
 * a stated way from rest.
 *
 * The first bend from rest that reaches the way counts. One that turns the hinges by more
 * than a whole circle in all is not looked for.
 *
 * @param points The ends of the links at rest, one more than there are links.
 * @param weights Degrees of the hinge before each link for each unit of the rate.
 * @param axis Unit direction that the hinges turn about.
 * @param held The fixed link, a fixed hinge and its bisector, or `both`
 *   ends. Only in the last case does just the way across the chord count.
 * @param way Metres.
 */
export function bendRate(
  points: readonly IAutoMovieVector3[],
  weights: readonly number[],
  axis: IAutoMovieVector3,
  held: number | { hinge: number } | "both",
  way: number,
): number {
  const count: number = weights.length;
  let chord: IAutoMovieVector3 | undefined;
  let square: number = 0;
  if (held === "both") {
    const first: IAutoMovieVector3 = points[0]!;
    const lastPt: IAutoMovieVector3 = points[count]!;
    chord = { x: lastPt.x - first.x, y: lastPt.y - first.y, z: lastPt.z - first.z };
    square = dot(chord, chord);
    if (square <= 0)
      throw new RangeError("A part that is held at both ends needs them apart");
  }
  let total: number = 0;
  let activeCount: number = 0;
  let activeHinge: number = -1;
  let activeWeight: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const weight: number = weights[i]!;
    total += Math.abs(weight);
    if (i > 0 && weight !== 0) {
      ++activeCount;
      activeHinge = i;
      activeWeight = weight;
    }
  }
  if (total <= 0)
    throw new RangeError("A part of one link does not sag: state shorter links or more halvings");

  const anchor: number = held === "both"
    ? 0
    : typeof held === "number"
      ? held
      : held.hinge;
  const last: number = 360 / total;

  // Closed form for a single active interior hinge when one link or that hinge's bisector is held:
  // every moving vertex rotates rigidly about points[activeHinge] by angle theta (or theta/2),
  // so farthest(rate) = 2 * R_max * |sin(theta / (2 * scale))|. Read only pivot and moving-side points.
  if (held !== "both" && activeCount === 1 && way > 0) {
    const ax: number = axis.x;
    const ay: number = axis.y;
    const az: number = axis.z;
    const divisor: number = quaternionNormalizationDivisor(ax, ay, az);
    const sx: number = ax / divisor;
    const sy: number = ay / divisor;
    const sz: number = az / divisor;
    const axisLen: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
    if (axisLen > 0) {
      const ux: number = sx / axisLen;
      const uy: number = sy / axisLen;
      const uz: number = sz / axisLen;
      const pivotPt: IAutoMovieVector3 = points[activeHinge]!;
      const px: number = pivotPt.x;
      const py: number = pivotPt.y;
      const pz: number = pivotPt.z;
      const isBisector: boolean =
        typeof held === "object" && held.hinge === activeHinge;
      const startIdx: number = isBisector
        ? 0
        : anchor < activeHinge
          ? activeHinge + 1
          : 0;
      const endIdx: number = isBisector
        ? count
        : anchor < activeHinge
          ? count
          : activeHinge - 1;
      let rMax: number = 0;
      let maxAxialDist: number = 0;
      for (let i: number = startIdx; i <= endIdx; ++i) {
        if (i === activeHinge) continue;
        const pt: IAutoMovieVector3 = points[i]!;
        const dx: number = pt.x - px;
        const dy: number = pt.y - py;
        const dz: number = pt.z - pz;
        const maxComp: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
        if (maxComp === 0) continue;
        if (maxComp > maxAxialDist) maxAxialDist = maxComp;
        // Scaled cross product |d x u| avoids double-u cancellation of d - (d.u)u on large on-axis points.
        const ndx: number = dx / maxComp;
        const ndy: number = dy / maxComp;
        const ndz: number = dz / maxComp;
        const cx: number = ndy * uz - ndz * uy;
        const cy: number = ndz * ux - ndx * uz;
        const cz: number = ndx * uy - ndy * ux;
        const r: number = maxComp * hypotBinary64(cx, cy, cz);
        if (r > rMax) rMax = r;
      }
      // If rMax is indistinguishable from axial rounding noise (e.g., on-axis point), defer to exact displacement check.
      const perpUncertain: boolean = rMax > 0 && rMax <= 32 * Number.EPSILON * maxAxialDist;
      const halfWay: number = way / 2;
      if (!perpUncertain) {
        if (rMax === 0 || halfWay > rMax * (1 + BOUNDARY_TOL))
          throw new RangeError("The part is too short to go that far aside");
        const scale: number = isBisector ? 2 : 1;
        if (halfWay < rMax * (1 - BOUNDARY_TOL)) {
          // Form (way / 2) / rMax without ever computing 2 * rMax, which overflows at 1e308.
          const halfRatio: number = halfWay / rMax;
          const rate: number =
            (2 * scale * asinBinary64(halfRatio) * RAD2DEG) /
            Math.abs(activeWeight);
          if (rate <= last * (1 - BOUNDARY_TOL)) return rate;
          if (rate > last * (1 + BOUNDARY_TOL))
            throw new RangeError("The part is too short to go that far aside");
        }
      }
    }
  }

  const rawPoints: IAutoMovieVector3[] = new Array(count + 1);
  for (let i: number = 0; i <= count; ++i) {
    const point: IAutoMovieVector3 = points[i]!;
    rawPoints[i] = { x: point.x, y: point.y, z: point.z };
  }
  if (!chord) {
    chord = subtract(rawPoints[count]!, rawPoints[0]!);
    square = dot(chord, chord);
  }

  const turned: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle(axis);
  const links: IAutoMovieVector3[] = new Array(count);
  for (let i: number = 0; i < count; ++i)
    links[i] = subtract(rawPoints[i + 1]!, rawPoints[i]!);
  const anchorPoint: IAutoMovieVector3 = rawPoints[anchor]!;
  const restOffsets: IAutoMovieVector3[] = new Array(count + 1);
  for (let i: number = 0; i <= count; ++i)
    restOffsets[i] = subtract(rawPoints[i]!, anchorPoint);
  const angles: Float64Array = new Float64Array(count);
  const moved: IAutoMovieVector3[] = new Array(count + 1);
  moved[0] = { x: 0, y: 0, z: 0 };

  /** Metres from the first end to the last one across the axis, at the rate that was read last. */
  let ends: number = held === "both" ? acrossAxis(chord) : 0;

  const farthest = (rate: number): number => {
    let angle: number = 0;
    for (let i: number = 0; i < count; ++i) {
      angle += weights[i]! * rate;
      angles[i] = angle;
    }

    const still: number = held === "both"
      ? 0
      : typeof held === "number"
        ? angles[held]!
        : (angles[anchor - 1]! + angles[anchor]!) / 2;
    for (let i: number = 0; i < count; ++i)
      moved[i + 1] = add(moved[i]!, rotateVector(turned(angles[i]! - still), links[i]!));
    // Held at both ends, the bent chain turns as a whole until its last point is on the line again.
    const back: ReturnType<typeof turned> | null = held === "both"
      ? turned(turnOntoChord(moved[count]!, chord, axis))
      : null;
    if (back) ends = acrossAxis(moved[count]!);
    const movedAnchor: IAutoMovieVector3 = moved[anchor]!;
    let widest: number = 0;
    for (let i: number = 0; i <= count; ++i) {
      const point: IAutoMovieVector3 = moved[i]!;
      const from: IAutoMovieVector3 = restOffsets[i]!;
      let dist: number;
      if (!back) {
        dist = length(subtract(subtract(point, movedAnchor), from));
      } else {
        const off: IAutoMovieVector3 = subtract(rotateVector(back, point), from);
        dist = length(addScaled(off, chord, -dot(off, chord) / square));
      }
      if (dist > widest) widest = dist;
    }
    return widest;
  };

  const wayTol: number = way * WAY_SHARE;
  const rateTol: number = Math.max(ANGLE_LIMIT / total, Number.MIN_VALUE);

  const closeBendRoot = (
    before: number,
    start: number,
    high: number,
    past: number,
  ): number => {
    if (past <= wayTol && (high - before) * total <= ANGLE_LIMIT) return high;
    let lo: number = before;
    let hi: number = high;
    let loMiss: number = start;
    let hiMiss: number = past;
    let lastRate: number = high;
    let lastMiss: number = past;
    const primary = bracketedRootSearch(
      (rate: number): number => {
        if (rate === before) return start;
        if (rate === high) return past;
        const miss: number = farthest(rate) - way;
        lastRate = rate;
        lastMiss = miss;
        if (miss < 0) {
          lo = rate;
          loMiss = miss;
        } else {
          hi = rate;
          hiMiss = miss;
        }
        return Math.abs(miss) <= wayTol && (hi - lo) * total <= ANGLE_LIMIT
          ? 0
          : miss;
      },
      before,
      high,
      rateTol,
      SEARCHES,
    );
    const primaryRate: number = primary.success
      ? primary.value
      : primary.value.at;
    const primaryMiss: number =
      primaryRate === before
        ? start
        : primaryRate === high
          ? past
          : primaryRate === lastRate
            ? lastMiss
            : farthest(primaryRate) - way;
    if (Math.abs(primaryMiss) <= wayTol || hi <= lo) return primaryRate;
    // Steep slope: the total chain rotation is already enclosed within ANGLE_LIMIT,
    // so finish narrowing the remaining bracket until displacement meets wayTol.
    return (
      findIllinoisRoot(
        (rate: number): number =>
          rate === lo ? loMiss : rate === hi ? hiMiss : farthest(rate) - way,
        lo,
        hi,
        wayTol,
        SEARCHES,
      ) ?? primaryRate
    );
  };

  // For a single active hinge near the 180-degree diameter boundary, test the exact unique peak
  // directly so speed-based stepping cannot stride past the maximum. Once reachability is certified,
  // solve the first root in closed form without iterative full-chain rotations.
  if (held !== "both" && activeCount === 1 && way > 0) {
    const isBisector: boolean =
      typeof held === "object" && held.hinge === activeHinge;
    const scale: number = isBisector ? 2 : 1;
    const fullPeak: number = (180 * scale) / Math.abs(activeWeight);
    const ratePeak: number = Math.min(last, fullPeak);
    const peak: number = farthest(ratePeak);
    const peakMiss: number = peak - way;
    if (peakMiss < 0)
      throw new RangeError("The part is too short to go that far aside");
    if (peakMiss === 0) return ratePeak;
    if (ratePeak === fullPeak && peak > 0) {
      const ratio: number = way / peak;
      if (ratio < 1)
        return Math.min(
          ratePeak,
          (2 * scale * asinBinary64(ratio) * RAD2DEG) / Math.abs(activeWeight),
        );
      return ratePeak;
    }
    return closeBendRoot(0, -way, ratePeak, peakMiss);
  }

  const step: number = last / (held === "both" ? STEPS_BOTH : STEPS);
  // Exact per-chain Lipschitz constant for farthest(rate) when one link or bisector is held:
  // each link j turns at rate (cumWeight[j] - stillWeight), so fixed links contribute 0.
  let speed: number = Infinity;
  if (held !== "both") {
    const cum: Float64Array = new Float64Array(count);
    let acc: number = 0;
    for (let i: number = 0; i < count; ++i) {
      acc += weights[i]!;
      cum[i] = acc;
    }
    const stillW: number = typeof held === "number"
      ? cum[held]!
      : 0.5 * (cum[anchor - 1]! + cum[anchor]!);
    let leftLip: number = 0;
    for (let i: number = 0; i < anchor; ++i)
      leftLip += Math.abs(cum[i]! - stillW) * length(links[i]!);
    let rightLip: number = 0;
    for (let i: number = anchor; i < count; ++i)
      rightLip += Math.abs(cum[i]! - stillW) * length(links[i]!);
    speed = Math.max(leftLip, rightLip) * (Math.PI / 180) * (1 + 1e-12);
    if (speed <= 0)
      throw new RangeError("The part is too short to go that far aside");
  }
  // Held at both ends, a point also goes as the chain is turned back onto its chord. That turn is
  // at most the way of the last point over its distance from the first one.
  let whole: number = 0;
  let bending: number = 0;
  if (held === "both") {
    let turn: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const size: number = length(links[i]!);
      whole += size;
      bending += Math.abs(turn += weights[i]!) * size;
    }
    bending *= (Math.PI / 180) * (1 + 1e-12);
  }

  /** The most that the way changes between two rates, from the distance of the ends at both. */
  const change = (from: number, to: number, before: number, after: number): number => {
    if (held !== "both") return speed * (to - from);
    const gone: number = bending * (to - from);
    const least: number = (before + after - gone) / 2;
    return least > 0 ? gone * (1 + whole / least) : Infinity;
  };
  const minSubSpan: number = Math.max(4 * Number.EPSILON * Math.max(1, last), Number.MIN_VALUE);
  let [low, short, lowEnds]: [number, number, number] = [0, -way, ends];
  while (low < last) {
    const high: number = Math.min(last, low + Math.max(step, -short / speed));
    const past: number = farthest(high) - way;
    const highEnds: number = ends;
    if (past >= 0) return closeBendRoot(low, short, high, past);
    // When the upper bound over [low, high] admits a peak >= way, refine in left-to-right
    // order so narrow double-root peaks or tangencies are never skipped.
    if (short + past + change(low, high, lowEnds, highEnds) >= 0) {
      const stack: [number, number, number, number, number, number][] =
        [[low, short, lowEnds, high, past, highEnds]];
      while (stack.length > 0) {
        const [a, fa, ea, b, fb, eb] = stack.pop()!;
        const most: number = change(a, b, ea, eb);
        if (fa + fb + most < 0) continue;
        // Where the chain closes on itself, no turn puts its last point back on the line.
        if (b - a <= (most === Infinity ? step * CLOSED_SHARE : minSubSpan)) continue;
        const m: number = 0.5 * (a + b);
        if (m <= a || m >= b) continue;
        const fm: number = farthest(m) - way;
        const em: number = ends;
        if (fm >= 0) return closeBendRoot(a, fa, m, fm);
        // Push right half first so left half is explored first (preserves exact first-root order).
        if (fm + fb + change(m, b, em, eb) >= 0) stack.push([m, fm, em, b, fb, eb]);
        if (fa + fm + change(a, m, ea, em) >= 0) stack.push([a, fa, ea, m, fm, em]);
      }
    }
    [low, short, lowEnds] = [high, past, highEnds];
  }
  throw new RangeError("The part is too short to go that far aside");

  function acrossAxis(one: IAutoMovieVector3): number {
    return length(addScaled(one, axis, -dot(one, axis)));
  }
}

/**
 * Relative displacement tolerance against the requested sag `way` (0.4% <= 0.5% policy limit,
 * leaving margin while cutting iterative multi-hinge and both-ends refinement).
 */
const WAY_SHARE: number = 0.004;

/** Maximum composed total hinge rotation uncertainty across the chain, degrees (<= 0.5 deg policy limit). */
const ANGLE_LIMIT: number = 0.5;

/** Steps after which the bracket has no number left in it, however the way grows. */
const SEARCHES: number = 60;

/** Least coarse steps for Lipschitz-certified held-link/bisector chains (10 degrees total). */
const STEPS: number = 36;

/** Least coarse steps when both ends are held (5 degrees total). */
const STEPS_BOTH: number = 72;

/** Share of a coarse step within which the ends of a chain that closes on itself count as one place. */
const CLOSED_SHARE: number = 1 / 1_048_576;

/** Relative margin around `2 * R_max` and `last` where closed-form boundary decisions fall back to exact verification. */
const BOUNDARY_TOL: number = 8 * Number.EPSILON;
