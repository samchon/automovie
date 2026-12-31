import { AutoMovieGeometryQuaternion } from "@automovie/geometry";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { solidSlack } from "../staging-reporting/solidSlack";
import type { ITravelSlice } from "./ITravelSlice";

/**
 * Take the pairs that count at a second: the named ones, and all whose links are near.
 *
 * Two links are near while the room between their balls is no wider than both balls.
 * On a fixed box its thickness along a separating axis also bounds the room.
 * An unbounded ground is near everything.
 */
export function pairsNear(
  { prepared, staging }: AutoMovieKinematicsClearanceMeasuring.IMovement,
  { named, second, side, alternate }: AutoMovieKinematicsClearanceMeasuring.IAt,
  slice: ITravelSlice | undefined,
): AutoMovieKinematicsClearanceMeasuring.IReading {
  const { bodies, first } = prepared;
  const { clearance, tolerance } = staging.staging;
  const slack: number = solidSlack(clearance?.tolerance ?? tolerance.distance);
  const none: Int32Array = first.map((): number => -1);
  if (slice === undefined || slice.pairs.length === 0)
    return { bodies, first: none, pairs: [], slack, findings: slice?.findings ?? [] };

  const { travel, findings, interval, owners } = slice;
  const places: Float64Array = new Float64Array(7 * travel.count);
  travel.place(
    second,
    second === interval.start
      ? "right"
      : second === interval.end
        ? "left"
        : side,
    places,
  );
  const count: number = bodies.links.length;
  /** Centre and radius of the ball of each link in the world, as far as a pair has asked for it. */
  const balls: Float64Array = new Float64Array(4 * count);
  const states: Uint8Array = new Uint8Array(count);
  const asked: Map<number, number> = new Map();
  for (const { a, b, gap } of named) {
    const pair: number = numberPair(
      first[a.body]! + a.link,
      first[b.body]! + b.link,
    );
    const known: number | undefined = asked.get(pair);
    if (known === undefined || gap > known) asked.set(pair, gap);
  }

  const pairs: AutoMovieKinematicsStatementMeasuring.ISolidPair[] = [];
  const read: Int32Array = none;
  const boxCache: Map<number, IBoxAxes | null> = new Map();
  for (const entry of slice.pairs) {
    const { pair } = entry;
    const { a, b, gap } = pair;
    if (!placeBall(a) || !placeBall(b)) continue;
    const own: number | undefined = asked.size === 0
      ? undefined
      : asked.get(numberPair(a, b));
    // The base bounds do not bound the placement in a candidate pose.
    const probe = entry.statement === null &&
      (alternate?.has(owners[a]!) ||
      alternate?.has(owners[b]!));
    if (own === undefined && !probe) {
      const dx: number = balls[4 * a]! - balls[4 * b]!;
      const dy: number = balls[4 * a + 1]! - balls[4 * b + 1]!;
      const dz: number = balls[4 * a + 2]! - balls[4 * b + 2]!;
      const apart: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (apart - gap > 2 * (balls[4 * a + 3]! + balls[4 * b + 3]!)) continue;
      if (entry.statement === null && (beyondBox(a, b, gap) || beyondBox(b, a, gap)))
        continue;
    }
    const limit: number = own === undefined ? gap : Math.max(gap, own);
    pairs.push(
      Object.is(limit, gap)
        ? entry
        : { ...entry, pair: { ...pair, gap: limit } },
    );
    read[owners[a]!] = first[owners[a]!]!;
    read[owners[b]!] = first[owners[b]!]!;
  }
  return { bodies, pairs, findings, slack, first: read };

  /** A wide floor's diagonal says nothing about the room above its face. */
  function beyondBox(link: number, other: number, gap: number): boolean {
    let cached: IBoxAxes | null | undefined = boxCache.get(link);
    if (cached === undefined) {
      const body = owners[link]!;
      if (first[body] !== link || !staging.bodies[body]!.fixed || bodies.faults[link] !== null) {
        cached = null;
      } else {
        const { solids } = bodies.links[link]!;
        const box = solids[0];
        if (solids.length !== 1 || box?.kind !== "box") {
          cached = null;
        } else {
          const at = 7 * travel.first[body]!;
          const rotation = AutoMovieGeometryQuaternion.multiply({
            x: places[at + 3]!, y: places[at + 4]!, z: places[at + 5]!, w: places[at + 6]!,
          }, box.transform.rotation);
          cached = { inv: AutoMovieGeometryQuaternion.inverse(rotation), halfExtents: box.halfExtents };
        }
      }
      boxCache.set(link, cached);
    }
    if (cached === null) return false;
    const radius = balls[4 * other + 3]!;
    const { inv, halfExtents } = cached;
    const offset = AutoMovieGeometryQuaternion.rotateVector(inv, {
      x: balls[4 * other]! - balls[4 * link]!,
      y: balls[4 * other + 1]! - balls[4 * link + 1]!,
      z: balls[4 * other + 2]! - balls[4 * link + 2]!,
    });
    return Math.abs(offset.x) - gap > 2 * (halfExtents.x + radius) ||
      Math.abs(offset.y) - gap > 2 * (halfExtents.y + radius) ||
      Math.abs(offset.z) - gap > 2 * (halfExtents.z + radius);
  }

  /** The same number for both orders of a pair. */
  function numberPair(one: number, other: number): number {
    return one <= other ? one * count + other : other * count + one;
  }

  /** Bring the ball of a link into the world. It is `false` where the body has no place. */
  function placeBall(link: number): boolean {
    if (states[link] !== UNASKED) return states[link] === PLACED;
    const body: number = owners[link]!;
    if (travel.first[body]! < 0) {
      states[link] = NOWHERE;
      return false;
    }
    states[link] = PLACED;
    const own: number = 4 * link;
    const at: number = 7 * (travel.first[body]! + link - first[body]!);
    const x: number = bodies.balls[own]!;
    const y: number = bodies.balls[own + 1]!;
    const z: number = bodies.balls[own + 2]!;
    const qx: number = places[at + 3]!;
    const qy: number = places[at + 4]!;
    const qz: number = places[at + 5]!;
    const qw: number = places[at + 6]!;
    const tx: number = 2 * (qy * z - qz * y);
    const ty: number = 2 * (qz * x - qx * z);
    const tz: number = 2 * (qx * y - qy * x);
    balls[own] = places[at]! + x + qw * tx + qy * tz - qz * ty;
    balls[own + 1] = places[at + 1]! + y + qw * ty + qz * tx - qx * tz;
    balls[own + 2] = places[at + 2]! + z + qw * tz + qx * ty - qy * tx;
    balls[own + 3] = bodies.balls[own + 3]!;
    return true;
  }
}

const UNASKED: number = 0;
const PLACED: number = 1;
const NOWHERE: number = 2;

interface IBoxAxes {
  readonly inv: ReturnType<typeof AutoMovieGeometryQuaternion.inverse>;
  readonly halfExtents: { readonly x: number; readonly y: number; readonly z: number };
}
