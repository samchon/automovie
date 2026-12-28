import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { rotateVector } from "../rotation/quaternion";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import type { ITraveller } from "./ITraveller";
import { reachAlong } from "./reachAlong";
import { readFacing } from "./readFacing";
import { surfaceSize } from "./surfaceSize";

/**
 * Follow two solids through a common pace in binary64 for as long as that proves them farther apart
 * than the margin.
 *
 * Along any unit direction n, the begin of B less the end of A is a lower bound of their gap, whoever
 * proposes n. While n stays, the origins move it evenly. A point p that turns by the vector w about the
 * origin of its body goes from n · p to at most n · p + n · (w × p) + |w|² |p| / 2, and n · (w × p) is
 * (n × w) · p, so the end of the body along n + n × w bounds all of them. The end is convex in its
 * direction, so between both seconds the bound lies on or above the chord less that square. Its first
 * root is where the next direction is asked.
 *
 * Every distance allows for its rounding, so what is close to the margin is left to exact numbers.
 *
 * @returns The last second up to which they are proven apart, `from` where nothing is.
 * @reference Mirtich (1996), "Impulse-based Dynamic Simulation of Rigid Body Systems", §2.3:
 *   conservative advancement by the motion along the normal between two convex bodies.
 */
export function clearTravel(
  first: ITraveller,
  own: ITraveller.ISolid,
  second: ITraveller,
  other: ITraveller.ISolid,
  from: number,
  to: number,
  margin: number,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): number {
  const sizeA: number = surfaceSize(first, own, from);
  const sizeB: number = surfaceSize(second, other, from);
  const error: number = SHAPE_ERROR * (sizeA + sizeB) + PLACE_ERROR * (placesOf(first, from) + placesOf(second, from)) + LEAST;
  if (!(error < Infinity)) return from;
  const [turnA, turnB]: readonly [Float64Array, Float64Array] = [new Float64Array(3), new Float64Array(3)];
  let at: number = from;
  let until: number = to;
  for (let look: number = 0; look < LOOKS; ++look) {
    if (!first.sweep(at, until, turnA) || !second.sweep(at, until, turnB)) return at;
    const a: IAutoMovieRigidTransform = first.glance(at);
    const b: IAutoMovieRigidTransform = second.glance(at);
    const apart: IAutoMovieVector3 = between(a, b);
    const goal: IAutoMovieVector3 = between(first.glance(until), second.glance(until));
    const bend: number = (squareOf(turnA) * sizeA + squareOf(turnB) * sizeB) / 2;
    let next: number = at;
    // The line between the middles settles most pairs that stay far apart.
    if (look === 0) {
      const [one, two]: readonly IAutoMovieVector3[] = [spot(own, a), spot(other, b)];
      next = go(apart.x + two!.x - one!.x, apart.y + two!.y - one!.y, apart.z + two!.z - one!.z);
    }
    if (next < until && readFacing(own, a.rotation, other, b.rotation, apart, work, out)) {
      const { x, y, z } = out.normal;
      next = Math.max(next, go(x, y, z));
    }
    if (next === to || next <= at) return next;
    // The chord to a late second follows corners that do not lead yet, so the next one is not much longer than this step.
    until = Math.min(to, next + AHEAD * (next - at));
    at = next;

    /** The second up to which one direction parts them. A direction that is none gives no number, which proves nothing. */
    function go(x: number, y: number, z: number): number {
      const length: number = hypotBinary64(x, y, z);
      x /= length;
      y /= length;
      z /= length;
      const endA: number = end(own, a.rotation, x, y, z);
      const endB: number = end(other, b.rotation, -x, -y, -z);
      const now: number = x * apart.x + y * apart.y + z * apart.z - endA - endB;
      const spare: number = now - margin - error;
      if (!(spare > error)) return at;
      const zeroA: boolean = turnA[0] === 0 && turnA[1] === 0 && turnA[2] === 0;
      const zeroB: boolean = turnB[0] === 0 && turnB[1] === 0 && turnB[2] === 0;
      const then: number = x * goal.x + y * goal.y + z * goal.z -
        (zeroA ? endA : end(own, a.rotation, ...turned(turnA, 1))) -
        (zeroB ? endB : end(other, b.rotation, ...turned(turnB, -1)));
      const change: number = then - now;
      if (spare + change - bend >= 0) return until;
      let share: number;
      if (bend === 0) {
        if (change >= 0) return at;
        share = spare / -change;
      } else {
        const scale: number = Math.max(Math.abs(change), bend, spare);
        const sc: number = change / scale;
        const sb: number = bend / scale;
        const ss: number = spare / scale;
        const root: number = Math.sqrt(sc * sc + 4 * sb * ss);
        share = sc > 0 ? (sc + root) / (2 * sb) : (2 * ss) / (root - sc);
      }
      const reached: number = at + share * SHORT * (until - at);
      if (!(reached > at && reached < until)) return at;
      // The second was rounded, so ask the bound at the share that it is. What is left out is for exact numbers.
      const part: number = (reached - at) / (until - at);
      return spare + part * (change - bend * part) >= 0 ? reached : at;

      /** The direction in which the far end of a turn is the end of the solid as it stands. */
      function turned(turn: Float64Array, sign: 1 | -1): [number, number, number] {
        const [u, v, w]: Float64Array = turn;
        return [sign * (x + y * w! - z * v!), sign * (y + z * u! - x * w!), sign * (z + x * v! - y * u!)];
      }
    }
  }
  return at;
}

/** How far a solid reaches from the origin of its body along a direction of the common frame. */
function end(solid: ITraveller.ISolid, rotation: IAutoMovieQuaternion, x: number, y: number, z: number): number {
  const { position, rotation: local } = solid.frame;
  const [u, v, w] = turnBack(rotation, x, y, z);
  return u * position.x + v * position.y + w * position.z + reachAlong(solid.body, ...turnBack(local, u, v, w));
}

/** Turn a direction into the axes of a frame. A turn about y keeps its height to the last bit. */
function turnBack({ x: a, y: b, z: c, w: s }: IAutoMovieQuaternion, x: number, y: number, z: number): [number, number, number] {
  const u: number = 2 * (b * z - c * y);
  const v: number = 2 * (c * x - a * z);
  const w: number = 2 * (a * y - b * x);
  return [x - s * u + (b * w - c * v), y - s * v + (c * u - a * w), z - s * w + (a * v - b * u)];
}

/** The middle of a solid from the origin of its body. */
function spot({ frame, body: { centre: [x, y, z] } }: ITraveller.ISolid, { rotation }: IAutoMovieRigidTransform): IAutoMovieVector3 {
  const local: IAutoMovieVector3 = rotateVector(frame.rotation, { x: x!, y: y!, z: z! });
  const { x: a, y: b, z: c } = frame.position;
  return rotateVector(rotation, { x: a + local.x, y: b + local.y, z: c + local.z });
}

function between({ position: a }: IAutoMovieRigidTransform, { position: b }: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
}

/** Sum of the coordinates between which the origin of a body runs. */
function placesOf({ stops, passed }: ITraveller, time: number): number {
  const index: number = passed(time);
  return [stops[Math.max(0, index)], stops[index + 1]].reduce((sum, stop) =>
    stop ? sum + Math.abs(stop.position.x) + Math.abs(stop.position.y) + Math.abs(stop.position.z) : sum, 0);
}

function squareOf([x, y, z]: Float64Array): number {
  return x! * x! + y! * y! + z! * z!;
}

/**
 * Metres of rounding for each metre of a solid. With u = 2^-53, `prepareArc` leaves less than 60 u in each
 * quaternion, which turns a point by less than 360 u of its distance. The rotation vector is off by less
 * than 128 u, and four rotations and the products of a direction up to 3.3 long round by less than 500 u.
 */
const SHAPE_ERROR: number = powerOfTwo(-42);

/** The same for each metre of the origins. They are interpolated, subtracted and multiplied within 22 u. */
const PLACE_ERROR: number = powerOfTwo(-47);

/** What products below the normal numbers can lose. */
const LEAST: number = powerOfTwo(-1000);

/** Share of the root that is taken, so that rounding the second does not pass it. */
const SHORT: number = 1 - powerOfTwo(-20);

/** How many times as far as the last step the next one looks. */
const AHEAD: number = 8;

/** Directions that are asked at most before the exact search goes on, as many as it asks itself. */
const LOOKS: number = 4096;
