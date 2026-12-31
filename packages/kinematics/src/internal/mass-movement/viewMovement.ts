import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import { piecesDuring } from "../least-work/piecesDuring";
import type { IMovementCurves } from "../motion-measuring/IMovementCurves";
import { takeRelationSide } from "./takeRelationSide";

/**
 * See the pieces of some bodies over one time as curves with one placement each.
 *
 * The bodies that hold them on the way to the world are seen too. The time around it in which all of them keep
 * their holders and their links comes back beside the curves, so that every part of it can use the same view.
 *
 * @returns `null` where a body has no curves of its root over the whole time, where a link comes off inside of it, or
 *   where a frame that moves by a rule holds one.
 */
export function viewMovement(
  { staging, pieces }: IMovement,
  bodies: Iterable<number>,
  time: IAutoMovieMotionInterval,
): IMovementView | null {
  const curves: IAutoMovieStagedCurve[] = [];
  const numbers: Map<IAutoMovieStagedCurve, number> = new Map();
  const seen: IMovementCurves.IBody[] = [];
  const open: Set<number> = new Set(bodies);
  let [start, end]: [number, number] = [-Infinity, Infinity];
  const numberOf = (curve: IAutoMovieStagedCurve): number => {
    let number: number | undefined = numbers.get(curve);
    if (number === undefined) {
      number = curves.push(curve) - 1;
      numbers.set(curve, number);
    }
    return number;
  };
  // A holder joins the set behind the body that it holds, so this goes on until the world holds the last one.
  for (const body of open) {
    const own: IAutoMovieResolvedPieces | undefined = piecesDuring(pieces, body, time);
    if (!own?.place || !own.attitude) return null;
    const { interval } = own;
    start = Math.max(start, interval.start);
    end = Math.min(end, interval.end);
    const parted: IAutoMovieStagedParted[] = [];
    for (const { link, place, attitude } of own.parted ?? []) {
      const from: number = place.times[0]!;
      if (from >= time.end) {
        end = Math.min(end, from);
        continue;
      }
      if (from > time.start) return null;
      start = Math.max(start, from);
      parted.push({ link, interval, place: numberOf(place), attitude: numberOf(attitude) });
    }
    const root = { interval, place: numberOf(own.place), attitude: numberOf(own.attitude) };
    let placement: IAutoMovieStagedPlacement = { type: "free", ...root };
    if (own.holder >= 0) {
      const holder: IHolder | null = holderOf(staging, own.holder, body);
      // A body that comes back to itself never gets to the world.
      if (!holder || holds(holder.body, body)) return null;
      if (holder.body >= 0) {
        placement = { type: "held", relation: own.holder, ...holder, ...root };
        open.add(holder.body);
      }
    }
    seen[body] = {
      rig: staging.bodies[body]!.rig,
      coordinates: Int32Array.from(own.coordinates, (curve) => (curve ? numberOf(curve) : -1)),
      still: own.still,
      placements: [placement],
      ...(parted.length > 0 && { parted }),
    };
  }
  return { motion: { curves, bodies: seen }, interval: { start, end } };

  /** Whether a body lies on the way from another one to the world, as far as it is seen. */
  function holds(from: number, body: number): boolean {
    for (let at: number = from; at >= 0;) {
      if (at === body) return true;
      const [placement] = seen[at]?.placements ?? [];
      at = placement?.type === "held" ? placement.body : -1;
    }
    return false;
  }
}

/** The link that carries a body in a relation, or -1 for the world. */
function holderOf(staging: IAutoMovieResolvedStaging, relation: number, body: number): IHolder | null {
  for (const frame of staging.statements[relation]!.frames.slice(0, 2)) {
    const side = takeRelationSide(staging, frame);
    if (!side.success || side.value.slides) return null;
    if (side.value.body !== body) return { body: side.value.body, link: side.value.link };
  }
  return null;
}

/** The movement that is seen. */
interface IMovement {
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
}

/** The curves of bodies over a time in which nothing changes what places them. */
interface IMovementView {
  readonly motion: IMovementCurves;

  /** Seconds. It holds the time that was asked for. */
  readonly interval: IAutoMovieMotionInterval;
}

interface IHolder {
  readonly body: number;
  readonly link: number;
}
