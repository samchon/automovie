import type {
  IAutoMovieModelCourseOval,
  IAutoMovieModelCoursePath,
  IAutoMovieTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import type { ICoursePath } from "./ICoursePath";
import {
  asinBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

/**
 * Read a course of straights and arcs by the way along it.
 *
 * An oval is the closed path of two straights and two half circles that starts at the `-X`
 * side of its middle.
 *
 * A copy with a length of its own lies between two places of the path at symmetric arc
 * distance whose chord has that exact length, as the link of a chain does on its pitch line.
 * Its middle and its direction are those of that chord.
 */
export function coursePath(
  course: IAutoMovieModelCourseOval | IAutoMovieModelCoursePath,
): ICoursePath {
  if (course.type === "oval") {
    const { lap, radius } = course;
    if (radius <= 0 || lap < 2 * Math.PI * radius)
      throw new RangeError("An oval requires a turn radius and a lap of a full circle at least");
    const straight: number = lap / 2 - Math.PI * radius;
    const side = [
      ...(straight > 0 ? [{ length: straight }] : []),
      { radius, turn: 180 },
    ];
    return read([...side, ...side], true, true, course.link, -radius, -straight / 2);
  }
  return read(course.pieces, !!course.closed, course.turns ?? true, course.link, 0, 0);
}

function read(
  pieces: IAutoMovieModelCoursePath["pieces"],
  closed: boolean,
  turns: boolean,
  link: number | undefined,
  x: number,
  z: number,
): ICoursePath {
  const about: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const laid: ILaidPiece[] = [];
  const ways: number[] = [0];
  const start: readonly [number, number] = [x, z];
  let way: number = 0;
  let heading: number = 0;
  for (const piece of pieces) {
    const arc: boolean = "radius" in piece;
    const turn: number = "radius" in piece ? piece.turn : 0;
    const length: number = "radius" in piece
      ? (piece.radius * Math.abs(turn) * Math.PI) / 180
      : piece.length;
    if (!(length > 0))
      throw new RangeError("A piece of a path needs a length, or a radius and a turn");
    const laying: ILaidPiece = {
      way, x, z, heading, turn, length,
      radius: "radius" in piece ? piece.radius : 0,
    };
    laid.push(laying);
    const steps: number = arc ? Math.ceil(Math.abs(turn) / ARC) : 1;
    for (let i: number = 1; i <= steps; ++i) ways.push(way + (length * i) / steps);
    ({ x, z } = placeOn(laying, length));
    way += length;
    heading += turn;
  }
  if (laid.length === 0) throw new RangeError("A path needs a piece");
  if (closed) {
    const apart: number = hypotBinary64(x - start[0], z - start[1]);
    const off: number = Math.abs(nearestCycle(heading, 0, 360));
    if (apart > CLOSES * way || off > 360 * CLOSES)
      throw new RangeError(
        `A closed path ends where it starts, and this one ends ${apart} m and ${off} degrees off`,
      );
  }
  if (link === undefined)
    return {
      length: way,
      closed,
      ways,
      at: (at): IAutoMovieTransform => {
        const on: IOnPath = placeAt(at);
        return of({ x: on.x, y: 0, z: on.z }, about(turns ? on.heading : 0));
      },
    };
  if (!(link > 0 && link < way))
    throw new RangeError(`A copy on a path of ${way} m is longer than 0 and shorter than the path`);
  const chordLength: number = link;
  const half: number = chordLength / 2;
  const wrap = (at: number): number => closed ? ((at % way) + way) % way : Math.min(way, Math.max(0, at));
  let minRadius: number = Infinity;
  for (const piece of laid)
    if (piece.radius > 0 && piece.radius < minRadius) minRadius = piece.radius;
  const fineStep: number = Math.max(
    chordLength / 64,
    minRadius < Infinity ? Math.min(half, minRadius * 0.25) : half,
  );
  const chordTolerance: number = 1e-12 * Math.max(1, chordLength);
  return {
    length: way,
    closed,
    // The link turns otherwise wherever one of its ends does.
    ways: [...new Set([0, way, ...ways.flatMap((at) => [wrap(at - half), wrap(at + half)])])].sort((a, b) => a - b),
    at: (at): IAutoMovieTransform => {
      const { back, front } = chordEnds(at);
      const [dx, dz] = [front.x - back.x, front.z - back.z];
      return of(
        { x: (back.x + front.x) / 2, y: 0, z: (back.z + front.z) / 2 },
        // Where the path crosses itself at both ends, the link lies along it.
        about(!turns ? 0 : hypotBinary64(dx, dz) > weldDistance(way) ? (atan2Binary64(dx, dz) * 180) / Math.PI : placeAt(at).heading),
      );
    },
  };

  /**
   * Find symmetric path points `(at - delta, at + delta)` separated by exact chord
   * length `chordLength`. With both ends on one straight or on one arc the distance has a
   * closed form. Beside a joint of two pieces the ends lie a little farther along than half the
   * chord, so Newton steps from there find them. Where the chord does not grow along these
   * steps, the first crossing of its length is bracketed and bisected.
   */
  function chordEnds(at: number): { readonly back: IOnPath; readonly front: IOnPath } {
    const sample = (pos: number): IOnPath => placeAt(closed ? wrap(pos) : pos);
    const pair = (delta: number): {
      readonly back: IOnPath;
      readonly front: IOnPath;
      readonly distance: number;
    } => {
      const back: IOnPath = sample(at - delta);
      const front: IOnPath = sample(at + delta);
      return {
        back,
        front,
        distance: hypotBinary64(front.x - back.x, front.z - back.z),
      };
    };
    const middle: number = closed ? wrap(at) : at;
    const { radius, way: from, length } = pieceAt(middle);
    if (radius > half) {
      const delta: number = radius * asinBinary64(half / radius);
      if (middle - delta >= from && middle + delta <= from + length) return pair(delta);
    }
    const initial = pair(half);
    if (Math.abs(initial.distance - chordLength) <= chordTolerance) return initial;
    const limit: number = closed ? way / 2 : Math.max(way, Math.abs(at)) + chordLength;
    if (initial.distance > chordLength) return initial;

    let near = initial;
    let reach: number = half;
    for (let round: number = 0; round < NEWTON_ROUNDS; ++round) {
      const { back, front, distance } = near;
      const [behind, ahead] = [(back.heading * Math.PI) / 180, (front.heading * Math.PI) / 180];
      // How fast the chord grows as both ends go on along the path.
      const growth: number = ((front.x - back.x) * (sinBinary64(behind) + sinBinary64(ahead)) +
        (front.z - back.z) * (cosBinary64(behind) + cosBinary64(ahead))) / distance;
      if (!(growth > 0)) break;
      reach += (chordLength - distance) / growth;
      if (!(reach >= half && reach <= half + fineStep)) break;
      near = pair(reach);
      if (Math.abs(near.distance - chordLength) <= chordTolerance) return near;
    }

    let prevDelta: number = half;
    let prevDistance: number = initial.distance;
    let prevPrevDelta: number = half;
    let step: number = fineStep;
    let steps: number = 0;

    while (prevDelta < limit) {
      const nextDelta: number = Math.min(limit, prevDelta + step);
      const next = pair(nextDelta);
      if (next.distance >= chordLength)
        return bisectChord(pair, prevDelta, nextDelta, chordLength, chordTolerance);
      if (next.distance < prevDistance) {
        const peakDelta: number = goldenPeak(
          (d: number): number => pair(d).distance,
          prevPrevDelta,
          nextDelta,
        );
        if (pair(peakDelta).distance >= chordLength)
          return bisectChord(pair, prevPrevDelta, peakDelta, chordLength, chordTolerance);
      }
      prevPrevDelta = prevDelta;
      prevDelta = nextDelta;
      prevDistance = next.distance;
      ++steps;
      if (steps >= 16) step = Math.min(half, step * 2);
    }
    return initial;
  }

  /** The place at a way. Before the start and beyond the end the path goes straight on. */
  function placeAt(at: number): IOnPath {
    if (at < 0) {
      const [first] = laid;
      return placeOn({ ...first!, turn: 0 }, at);
    }
    if (at > way) return placeOn({ way, x, z, heading, turn: 0, length: 1, radius: 0 }, at - way);
    const piece: ILaidPiece = pieceAt(at);
    return placeOn(piece, at - piece.way);
  }

  /** The piece on which a way lies, the first or the last one beyond the ends. */
  function pieceAt(at: number): ILaidPiece {
    const next: number = laid.findIndex((one) => one.way > at);
    return laid.at(next === -1 ? -1 : Math.max(0, next - 1))!;
  }
}

/** Refine a monotone bracket `[low, high]` where chord distance crosses `target`. */
function bisectChord(
  pair: (delta: number) => {
    readonly back: IOnPath;
    readonly front: IOnPath;
    readonly distance: number;
  },
  low: number,
  high: number,
  target: number,
  tolerance: number,
): { readonly back: IOnPath; readonly front: IOnPath } {
  let lo: number = low;
  let hi: number = high;
  let best = pair(hi);
  for (let i: number = 0; i < 56; ++i) {
    const mid: number = (lo + hi) / 2;
    best = pair(mid);
    if (
      Math.abs(best.distance - target) <= tolerance ||
      hi - lo <= 1e-15 * Math.max(1, hi)
    )
      return best;
    if (best.distance < target) lo = mid;
    else hi = mid;
  }
  return best;
}

/** Locate the local maximum of a unimodal chord-distance slice on `[low, high]`. */
function goldenPeak(
  measure: (delta: number) => number,
  low: number,
  high: number,
): number {
  const ratio: number = 0.6180339887498949;
  let a: number = low;
  let b: number = high;
  let c: number = b - ratio * (b - a);
  let d: number = a + ratio * (b - a);
  let fc: number = measure(c);
  let fd: number = measure(d);
  for (let i: number = 0; i < 28; ++i) {
    if (fc < fd) {
      a = c;
      c = d;
      fc = fd;
      d = a + ratio * (b - a);
      fd = measure(d);
    } else {
      b = d;
      d = c;
      fd = fc;
      c = b - ratio * (b - a);
      fc = measure(c);
    }
  }
  return (a + b) / 2;
}

/** A place on a path and the direction of the path there, degrees from `+Z` toward `+X`. */
interface IOnPath {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

/** The place some way along a piece. */
function placeOn(
  { x, z, heading, turn, length, radius }: ILaidPiece,
  way: number,
): IOnPath {
  const from: number = (heading * Math.PI) / 180;
  if (turn === 0)
    return { x: x + way * sinBinary64(from), z: z + way * cosBinary64(from), heading };
  const now: number = heading + (turn * way) / length;
  const to: number = (now * Math.PI) / 180;
  const side: number = Math.sign(turn) * radius;
  return {
    x: x + side * (cosBinary64(from) - cosBinary64(to)),
    z: z + side * (sinBinary64(to) - sinBinary64(from)),
    heading: now,
  };
}

/** A piece where it lies on its path. */
interface ILaidPiece {
  /** Way at which it starts, metres. */
  readonly way: number;
  readonly x: number;
  readonly z: number;
  /** Direction in which it starts, degrees from `+Z` toward `+X`. */
  readonly heading: number;
  readonly turn: number;
  readonly length: number;
  readonly radius: number;
}

/**
 * Degrees of an arc for which one straight way stands. It lies off the arc by a five
 * hundredth of the radius, half a millimetre on a wheel of half a metre across.
 */
const ARC: number = 7.5;

/**
 * Greatest number of Newton steps beside a joint. Each squares the share that is left, so a
 * tenth of the chord falls below its tolerance in four.
 */
const NEWTON_ROUNDS: number = 8;

/** Share of its length by which the sizes that an author rounds may keep a closed path from closing. */
const CLOSES: number = 1e-6;
