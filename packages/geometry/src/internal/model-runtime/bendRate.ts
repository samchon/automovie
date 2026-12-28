import type { IAutoMovieVector3 } from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
  const rawPoints: IAutoMovieVector3[] = new Array(count + 1);
  for (let i: number = 0; i <= count; ++i) {
    const point: IAutoMovieVector3 = points[i]!;
    rawPoints[i] = { x: point.x, y: point.y, z: point.z };
  }
  const chord: IAutoMovieVector3 = subtract(rawPoints[count]!, rawPoints[0]!);
  const square: number = dot(chord, chord);
  if (held === "both" && square <= 0)
    throw new RangeError("A part that is held at both ends needs them apart");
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
  if (!(total > 0))
    throw new RangeError("A part of one link does not sag: state shorter links or more halvings");

  const anchor: number = held === "both"
    ? 0
    : typeof held === "number"
      ? held
      : held.hinge;
  const last: number = 360 / total;

  // Closed form for a single active interior hinge when one link or that hinge's bisector is held:
  // every moving vertex rotates rigidly about rawPoints[activeHinge] by angle theta (or theta/2),
  // so farthest(rate) = 2 * R_max * |sin(theta / (2 * scale))|.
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
      const pivot: IAutoMovieVector3 = rawPoints[activeHinge]!;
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
      for (let i: number = startIdx; i <= endIdx; ++i) {
        const pt: IAutoMovieVector3 = rawPoints[i]!;
        const dx: number = pt.x - pivot.x;
        const dy: number = pt.y - pivot.y;
        const dz: number = pt.z - pivot.z;
        const along: number = dx * ux + dy * uy + dz * uz;
        const r: number = hypotBinary64(
          dx - along * ux,
          dy - along * uy,
          dz - along * uz,
        );
        if (r > rMax) rMax = r;
      }
      const maxChord: number = 2 * rMax;
      if (maxChord === 0 || way > maxChord * (1 + BOUNDARY_TOL))
        throw new RangeError("The part is too short to go that far aside");
      if (way < maxChord * (1 - BOUNDARY_TOL)) {
        const scale: number = isBisector ? 2 : 1;
        const rate: number =
          (2 * scale * asinBinary64(way / maxChord) * RAD2DEG) /
          Math.abs(activeWeight);
        if (rate <= last * (1 - BOUNDARY_TOL)) return rate;
        if (rate > last * (1 + BOUNDARY_TOL))
          throw new RangeError("The part is too short to go that far aside");
      }
    }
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

  const farthest = (rate: number): number => {
    let angle: number = 0;
    for (let i: number = 0; i < count; ++i)
      angles[i] = angle += weights[i]! * rate;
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

  const step: number = last / STEPS;
  // No point goes faster than all hinges together would carry one at the length of the chain. A
  // chain that is held at both ends has no such limit, as it also turns about its first point.
  const speed: number = held === "both"
    ? Infinity
    : (total * Math.PI / 180) * links.reduce((sum, link) => sum + length(link), 0);
  let [low, short]: [number, number] = [0, -way];
  while (low < last) {
    const high: number = Math.min(last, low + Math.max(step, -short / speed));
    const past: number = farthest(high) - way;
    if (past >= 0) {
      const [before, start] = [low, short];
      return findIllinoisRoot(
        (rate) => rate === before ? start : rate === high ? past : farthest(rate) - way,
        before,
        high,
        way * MISS,
        SEARCHES,
      ) ?? high;
    }
    [low, short] = [high, past];
  }
  throw new RangeError("The part is too short to go that far aside");
}

/** Share of the way by which the bend may miss it. It is far below what is drawn, and above the rounding of the links. */
const MISS: number = 1e-12;

/** Steps after which the bracket has no number left in it, however the way grows. */
const SEARCHES: number = 60;

/** Least steps of the bend are 5 degrees, 72 to a whole circle: the way grows evenly within one of them. */
const STEPS: number = 72;

/** Relative margin around `2 * R_max` and `last` where closed-form boundary decisions fall back to exact verification. */
const BOUNDARY_TOL: number = 8 * Number.EPSILON;
