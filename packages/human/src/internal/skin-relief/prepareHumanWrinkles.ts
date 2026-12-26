import { AutoMovieGeometryMath, AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_WRINKLE_ZONE } from "./HUMAN_WRINKLE_ZONE";
import type { IHumanFaceLandmarks } from "./IHumanFaceLandmarks";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { fadeHumanRelief } from "./fadeHumanRelief";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";
import { noiseHumanWrinkle } from "./noiseHumanWrinkle";

/**
 * Lay one face's wrinkles out and return their height at any unwrapped place.
 *
 * A wrinkle is a narrow Gaussian valley between broader raised shoulders. Its depth and width
 * wander along the line, and it shows only inside its own facial zone.
 *
 * The returned height is in millimetres, negative in a valley. Its arguments
 * are the unwrapped place and the forward component of the unit normal.
 *
 * @reference [UMA](https://github.com/umasteeringgroup/UMA): the masks, the grid and the
 *   evaluation of its wrinkles, ported. The grid spans the curves instead of fixed heights
 *   of a head, and a zone's mask is evaluated only where one of its curves reaches, neither
 *   of which changes a height
 *
 * @param face Wearer's landmarks.
 * @param seed Unsigned 32-bit seed.
 */
export function prepareHumanWrinkles(
  face: IHumanFaceLandmarks,
  seed: number,
): (across: number, up: number, facing: number) => number {
  const curves: IHumanWrinkleCurve[] = layHumanWrinkleCurves(face, seed);
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (const c of curves) {
    left = Math.min(left, c.low[0]);
    right = Math.max(right, c.high[0]);
    bottom = Math.min(bottom, c.low[1]);
    top = Math.max(top, c.high[1]);
  }
  const columns: number = Math.floor((right - left) / CELL) + 1;
  const rows: number = Math.floor((top - bottom) / CELL) + 1;
  // Each cell lists `[curve, segment]` pairs, the segments of a curve together.
  const grid: (number[] | undefined)[] = new Array<number[] | undefined>(
    columns * rows,
  );
  for (let index: number = 0; index < curves.length; ++index) {
    const c: IHumanWrinkleCurve = curves[index]!;
    const count: number = c.along.length;
    const segLimit: number = Math.max(1, count - 1);
    const reach: number = c.reach;
    for (let k: number = 0; k < segLimit; ++k) {
      const kNext: number = k + 1 < count ? k + 1 : count - 1;
      const ax: number = c.points[2 * k]!;
      const ay: number = c.points[2 * k + 1]!;
      const bx: number = c.points[2 * kNext]!;
      const by: number = c.points[2 * kNext + 1]!;
      const x0: number = Math.floor((Math.min(ax, bx) - reach - left) / CELL);
      const x1: number = Math.floor((Math.max(ax, bx) + reach - left) / CELL);
      const y0: number = Math.floor((Math.min(ay, by) - reach - bottom) / CELL);
      const y1: number = Math.floor((Math.max(ay, by) + reach - bottom) / CELL);
      for (let y: number = y0; y <= y1; ++y)
        for (let x: number = x0; x <= x1; ++x)
          (grid[y * columns + x] ??= []).push(index, k);
    }
  }

  const tubes: IHumanWrinkleCurve[][] = Array.from(
    { length: ZONES },
    (): IHumanWrinkleCurve[] => [],
  );
  for (const c of curves)
    if (c.zone === HUMAN_WRINKLE_ZONE.bunnyLines || c.bulge > 0)
      tubes[c.zone]!.push(c);

  const place: IPlace = { sign: 1, along: 0 };
  const masks: Float64Array = new Float64Array(ZONES);
  let segSqDist: Float64Array = new Float64Array(16);
  let segAlong: Float64Array = new Float64Array(16);

  function tube(
    zone: number,
    x: number,
    y: number,
    lateral: number,
    medial: number,
  ): number {
    let best: number = 0;
    for (const c of tubes[zone]!) {
      if (x < c.low[0] - lateral || x > c.high[0] + lateral ||
          y < c.low[1] - lateral || y > c.high[1] + lateral) continue;
      let nearest: number = Infinity;
      let sign: number = 1;
      let along: number = 0;
      for (let k: number = 0; k + 1 < c.along.length; ++k) {
        const squared: number = measureSquared(c, k, x, y, place);
        if (squared >= nearest) continue;
        nearest = squared;
        sign = place.sign;
        along = place.along;
      }
      const absDist: number = nearest === Infinity ? 0 : Math.sqrt(nearest);
      const signed: number = absDist * sign;
      const reach: number = signed * c.bulgeSide >= 0 ? lateral : medial;
      best = Math.max(
        best,
        U.smoothstepBetween(reach, reach * 0.35, absDist) *
          U.smoothstepBetween(-3, 4, along) *
          U.smoothstepBetween(c.length + 4, c.length - 4, along),
      );
    }
    return best;
  }

  function mask(zone: number, x: number, y: number): number {
    switch (zone) {
      case HUMAN_WRINKLE_ZONE.foreheadRight:
      case HUMAN_WRINKLE_ZONE.foreheadLeft:
        // The halves touch at the midline and fade a little towards it.
        return (x >= 0) === (zone === HUMAN_WRINKLE_ZONE.foreheadRight)
          ? forehead(face, x, y) * (0.65 + 0.35 * U.smoothstepBetween(0, 6, Math.abs(x)))
          : 0;
      case HUMAN_WRINKLE_ZONE.glabella:
        return ellipse(x, y - face.noseRoot[1] - 22, 23, 15, 0.5);
      case HUMAN_WRINKLE_ZONE.noseRoot:
        return ellipse(x, y - face.noseRoot[1] - 4.5, 13, 7, 0.55);
      case HUMAN_WRINKLE_ZONE.bunnyLines:
        return tube(zone, x, y, 4, 4);
      case HUMAN_WRINKLE_ZONE.crowsFeetRight:
        return crow(face, x, y);
      case HUMAN_WRINKLE_ZONE.crowsFeetLeft:
        return crow(face, -x, y);
      case HUMAN_WRINKLE_ZONE.nasolabialRight:
      case HUMAN_WRINKLE_ZONE.nasolabialLeft:
        return tube(zone, x, y, 17, 4.5);
      case HUMAN_WRINKLE_ZONE.mouthCornerRight:
      case HUMAN_WRINKLE_ZONE.mouthCornerLeft:
        return tube(zone, x, y, 8, 4);
      case HUMAN_WRINKLE_ZONE.lipLines:
        return (
          ellipse(x, y - (face.upperLipBorder + face.lowerLipBorder) * 0.5 - 4, 17.5, 25, 0.35) *
          U.smoothstepBetween(face.noseBase + 1, face.noseBase - 3, y)
        );
      default:
        return ellipse(x - face.chin[0], y - face.chin[1], 17, 12, 0.5);
    }
  }

  return (across: number, up: number, facing: number): number => {
    const front: number = U.smoothstepBetween(-0.25, 0.1, facing);
    const column: number = Math.floor((across - left) / CELL);
    const row: number = Math.floor((up - bottom) / CELL);
    if (front <= 0 || column < 0 || row < 0 || column >= columns || row >= rows)
      return 0;
    const list: number[] | undefined = grid[row * columns + column];
    if (list === undefined) return 0;
    masks.fill(-1);
    let height: number = 0;
    for (
      let start: number = 0, end: number = 0;
      start < list.length;
      start = end
    ) {
      const c: IHumanWrinkleCurve = curves[list[start]!]!;
      end = start + 2;
      while (end < list.length && list[end] === list[start]) end += 2;
      if (
        across < c.low[0] ||
        across > c.high[0] ||
        up < c.low[1] ||
        up > c.high[1]
      )
        continue;
      const segCount: number = (end - start) >> 1;
      const reachSq: number = c.reach * c.reach;
      let best: number = Infinity;
      let bestSign: number = 1;
      let bestAlong: number = 0;
      if (segCount === 1) {
        best = measureSquared(c, list[start + 1]!, across, up, place);
        if (best > reachSq) continue;
        bestSign = place.sign;
        bestAlong = place.along;
      } else {
        if (segCount > segSqDist.length) {
          segSqDist = new Float64Array(segCount);
          segAlong = new Float64Array(segCount);
        }
        for (let e: number = start, sIdx: number = 0; e < end; e += 2, ++sIdx) {
          const squared: number = measureSquared(
            c,
            list[e + 1]!,
            across,
            up,
            place,
          );
          segSqDist[sIdx] = squared;
          segAlong[sIdx] = place.along;
          if (squared >= best) continue;
          best = squared;
          bestSign = place.sign;
          bestAlong = place.along;
        }
        if (best > reachSq) continue;
      }
      const nearest: number = Math.sqrt(best);
      const signed: number = nearest * bestSign;
      let shown: number = 0;
      const z0: number = c.zone;
      if (z0 !== 0) {
        if (masks[z0]! < 0) masks[z0] = mask(z0, across, up) * front;
        shown += masks[z0]!;
      }
      const z1: number = c.pairZone;
      if (z1 !== 0) {
        if (masks[z1]! < 0) masks[z1] = mask(z1, across, up) * front;
        shown += masks[z1]!;
      }
      if (shown <= 0) continue;
      let along: number = bestAlong;
      if (segCount > 1) {
        // The nearest point of a wavy line can jump between distant parts, so
        // candidates blend their place along the line.
        const softMax: number = nearest + 3 * SOFT_NEAREST;
        const softMaxSq: number = softMax * softMax;
        let sum: number = 0;
        let weighted: number = 0;
        for (let sIdx: number = 0; sIdx < segCount; ++sIdx) {
          const sq: number = segSqDist[sIdx]!;
          if (sq > softMaxSq) continue;
          const x: number = (Math.sqrt(sq) - nearest) / SOFT_NEAREST;
          if (x > 3) continue;
          const w: number = fadeHumanRelief(x * x);
          sum += w;
          weighted += w * segAlong[sIdx]!;
        }
        along = weighted / sum;
      }
      height += section(c, signed, along, shown);
    }
    return height;
  };
}

/** Where a point lies beside a line: side sign and arc length. */
interface IPlace {
  sign: number;
  along: number;
}

/** Cell of the acceleration grid, millimetres. */
const CELL: number = 3;

/** Blend width between candidate nearest points, millimetres. */
const SOFT_NEAREST: number = 0.8;

/** Zone indices, zero included. */
const ZONES: number = 14;

/** Squared distance from a point to one segment, with its side sign and arc length. */
function measureSquared(
  c: IHumanWrinkleCurve,
  k: number,
  x: number,
  y: number,
  out: IPlace,
): number {
  const ax: number = c.points[2 * k]!;
  const ay: number = c.points[2 * k + 1]!;
  if (c.along.length === 1) {
    const dx: number = x - ax;
    const dy: number = y - ay;
    out.sign = 1;
    out.along = 0;
    return dx * dx + dy * dy;
  }
  const bx: number = c.points[2 * k + 2]! - ax;
  const by: number = c.points[2 * k + 3]! - ay;
  const square: number = bx * bx + by * by;
  const t: number = square > 0
    ? Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / square))
    : 0;
  const dx: number = x - ax - bx * t;
  const dy: number = y - ay - by * t;
  out.sign = bx * (y - ay) - by * (x - ax) >= 0 ? 1 : -1;
  out.along = c.along[k]! + (c.along[k + 1]! - c.along[k]!) * t;
  return dx * dx + dy * dy;
}

/** One line's height at a signed distance and arc length, as `Accumulate`. */
function section(
  c: IHumanWrinkleCurve,
  d: number,
  along: number,
  shown: number,
): number {
  let envelope: number = U.smoothstepBetween(0, 0.5, shown);
  let width: number = c.width;
  if (c.along.length > 1) {
    envelope *=
      U.smoothstepBetween(0, Math.max(c.taper[0], 0.01), along) *
      U.smoothstepBetween(c.length, c.length - Math.max(c.taper[1], 0.01), along) *
      (1 - c.wander +
        c.wander * (0.35 +
        1.3 * noiseHumanWrinkle(along / 7, c.seed)));
    if (c.breaks > 0)
      envelope *= U.smoothstepBetween(
        c.breaks - 0.25, c.breaks + 0.25, noiseHumanWrinkle(along / 9 + 17.3, c.seed ^ 0x2f),
      );
    width *= 0.8 + 0.45 * noiseHumanWrinkle(along / 9 + 5.1, c.seed ^ 0x6b);
  }
  if (envelope <= 0) return 0;
  const u: number = d / width;
  const us: number = d / (width * c.shoulder);
  const off: number = (d * c.bulgeSide - c.bulgeOffset) / c.bulgeWidth;
  return envelope * (
    c.depth * (fadeHumanRelief(us * us) * c.roll - fadeHumanRelief(u * u)) +
    c.bulge * fadeHumanRelief(off * off)
  );
}

/** One inside an ellipse, falling to zero at its edge over a share of its radius. */
function ellipse(
  x: number,
  y: number,
  rx: number,
  ry: number,
  feather: number,
): number {
  return 1 - U.smoothstepBetween(1 - feather, 1, AutoMovieGeometryMath.hypot(x / rx, y / ry));
}

/** The skin above the brow, lifted in the middle where the glabella takes over. */
function forehead(face: IHumanFaceLandmarks, x: number, y: number): number {
  const bx: number = Math.abs(x) - face.browPeak[0];
  const brow: number = face.browPeak[1] - 0.0045 * bx * bx;
  const bottom: number = Math.max(
    brow - 3,
    face.noseRoot[1] + 14 + 14 * fadeHumanRelief((x * x) / (20 * 20)),
  );
  return (
    U.smoothstepBetween(bottom, bottom + 5, y) *
    U.smoothstepBetween(face.foreheadTop + 2, face.foreheadTop - 7, y) *
    U.smoothstepBetween(76, 50, Math.abs(x)) *
    ellipse(x, y - face.foreheadTop + 28, 80, 44, 0.45)
  );
}

/** The fan beyond the outer corner of the right eye and the folds under it. */
function crow(face: IHumanFaceLandmarks, x: number, y: number): number {
  const dx: number = x - face.eyeOuter[0] - 4;
  const dy: number = y - face.eyeOuter[1];
  const r: number = AutoMovieGeometryMath.hypot(dx, dy);
  const angle: number = (AutoMovieGeometryMath.atan2(dy, dx) * 180) / Math.PI;
  const fan: number =
    U.smoothstepBetween(30, 24, r) *
    U.smoothstepBetween(-62, -48, angle) *
    U.smoothstepBetween(50, 38, angle) *
    U.smoothstepBetween(1.5, 4, r + Math.max(0, dx));
  const ex: number = x - face.eye[0];
  const ey: number = y - face.eye[1];
  const under: number =
    ellipse(ex - 2, ey + 4, 21, 12, 0.4) *
    U.smoothstepBetween(-2.5, -6.5, ey) *
    U.smoothstepBetween(-13, -8, ex);
  return Math.max(fan, under) *
    (1 -
      ellipse(ex, ey, face.eyeRadius[0] + 1.5, face.eyeRadius[1] + 1.5, 0.3));
}
