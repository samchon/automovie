import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieRigRange,
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { acosBinary64, atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { placeLinks } from "./placeLinks";
import { prepareFloorSurface } from "./prepareFloorSurface";
import { roomInSums } from "./roomInSums";

/** Steps back from the full pose, each 1/16 of the way, that look for an opening. */
const STEPS: number = 16;

/** Halvings of the last step. They leave 1/4,096 of the way. */
const HALVINGS: number = 8;

/** Least share of the links of the chain in a point that the ceiling stops. */
const HELD: number = 0.5;

/** One turn of the chain in numbers. */
interface IChainLink {
  readonly link: number;
  readonly coordinate: number;
  readonly clearance: number;
}

/** A point with its place in the frame of each link that carries it. */
interface IFloorPoint {
  readonly arms: readonly { readonly link: number; readonly arm: IAutoMovieVector3; readonly weight: number }[];

  /** Part of it that the chain carries. */
  readonly share: number;

  /** Its height over the floor at rest where that is below it, else 0. */
  readonly limit: number;
}

/**
 * Prepare the stop of a chain of links on a floor and under a ceiling.
 *
 * From the first link on, one whose origin came too low rises along the normal, and a turn that
 * carries the next one too low goes back to the angle at which that one comes to its clearance.
 * The height of the next one is `A + B cos(turn) + C sin(turn)`, so the angle has a closed form.
 *
 * A point of the skin follows several links and can stay lower than they are. A rise `d` of the
 * chain raises a point by `d` times the share `s` of the chain in it, so the greatest
 * `deficit / s` over the points clears them all. The remaining share rides the link that carries
 * the floor and stays at its height at rest, which is no deficit, so a small `s` never makes the
 * rise large. A rise keeps the place of a point along the plane, so one step also clears a relief.
 *
 * Under a ceiling the links move from rest toward their pose, lying on the floor, and halt at the
 * last share of the way at which each point stays clear, or no deeper than the link under it alone
 * puts it. A point that the chain carries by less than half goes with that link, and halting would
 * not hold it. Steps back from the full pose bracket that share and halving narrows it.
 *
 * The floor is continuous in the pose, and the rig at rest is unchanged. A halt is continuous
 * while its opening stays the last one on the way.
 *
 * @param rest The rig at rest.
 * @param numberOf The reader of the names of this rig.
 * @returns The stop of a pose, which changes its values, its lifts and its frames in place, or
 *   `null` when the rig lacks what the floor names.
 * @reference pixiv three-vrm 52e0060 (MIT),
 *   `packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts` `_collision` and
 *   `VRMSpringBoneColliderShapePlane.ts`: from the root on, each far end leaves the plane by its
 *   radius and keeps its length.
 * @reference Box2D v2.4.1 (MIT), `src/collision/b2_time_of_impact.cpp` `b2TimeOfImpact`: the share
 *   of a sweep at which two shapes meet, found by root finding on their separation.
 */
export function prepareRigFloor(
  rig: INumberedRig,
  rest: IPosedRig,
  floor: IAutoMovieSkinFloor,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
): ((posed: IPosedRig, lifts: Float64Array) => void) | null {
  const { links, coordinates } = rig;
  const turns: readonly number[] = floor.chain.map(({ coordinate }) => numberOf(coordinate));
  if (turns.some((one) => one < 0 || coordinates[one]!.motion !== "turn")) return null;
  const start: number = coordinates[turns[0]!]!.link;
  const { parent: carrier, last } = links[start]!;
  const linkOf = (id: string): number => links.findIndex((one) => one.id === id);
  const roof: number = floor.ceiling ? linkOf(floor.ceiling.link) : -1;
  if (floor.ceiling && roof < 0) return null;
  const inChain = (link: number): boolean => link >= start && link <= last;
  if (floor.points.some((point) => point.links.some((id) => linkOf(id) !== carrier && !inChain(linkOf(id)))))
    return null;

  const normal: IAutoMovieVector3 = V.normalize(floor.normal);
  const under = prepareFloorSurface(floor);
  const over = floor.ceiling ? prepareFloorSurface(floor.ceiling) : null;
  /** Coordinates of the chain and of all that hangs on it. */
  const governed: readonly number[] = coordinates.flatMap(({ link }, number) =>
    inChain(link) ? [number] : [],
  );
  // The links are placed in the frame of the one that carries the floor.
  const frames: Float64Array = new Float64Array(7 * links.length);
  frames[7 * carrier + 6] = 1;
  const place = (values: ArrayLike<number>, lifts: Float64Array | null): void =>
    placeLinks(rig, values, frames, start, last, lifts);
  const heightOf = (point: IAutoMovieVector3): number => V.dot(normal, point) - floor.offset;
  const heightAt = (link: number): number => heightOf(linkPlace(frames, link));

  place(rest.values, null);
  const chain: readonly IChainLink[] = floor.chain.map(({ clearance }, index): IChainLink => {
    const coordinate: number = turns[index]!;
    const { link } = coordinates[coordinate]!;
    return { link, coordinate, clearance: Math.min(clearance, heightAt(link)) };
  });
  const tip: number = chain.at(-1)!.link;
  const tail: IAutoMovieVector3 = placeIn(tip, floor.end.position);
  /** Height of what the turn of a member of the chain carries: the next one, or the end. */
  const heightAfter = (index: number): number => {
    const next: IChainLink | undefined = chain[index + 1];
    return next
      ? heightAt(next.link)
      : heightOf(V.add(linkPlace(frames, tip), rotateVector(linkTurn(frames, tip), tail)));
  };
  const endClearance: number = Math.min(floor.end.clearance, heightAfter(chain.length - 1));
  const drafts = floor.points.map(({ position, links: ids, weights }) => {
    const arms = ids.map((id, slot) => ({
      link: linkOf(id),
      arm: placeIn(linkOf(id), position),
      weight: weights[slot]!,
    }));
    return {
      arms,
      share: arms.reduce((sum, { link, weight }) => sum + (link === carrier ? 0 : weight), 0),
    };
  });
  const places: Float64Array = new Float64Array(3 * drafts.length);
  skin(drafts);
  const points: readonly IFloorPoint[] = drafts.map((draft, index) => ({
    ...draft,
    limit: Math.min(0, under(places, 3 * index)),
  }));
  const resting: Float64Array = places.slice();
  const seatAtRest = seatOf(rest.frames);

  return (posed, lifts): void => {
    const { values } = posed;
    if (governed.every((one) => values[one] === rest.values[one])) return;
    let laid: Float64Array = values.slice();
    let raised: Float64Array = lie(laid);
    if (over && passes(posed.frames)) {
      const share = (part: number): void => {
        laid = values.slice();
        for (const one of governed)
          laid[one] = rest.values[one]! + part * (values[one]! - rest.values[one]!);
        raised = lie(laid);
      };
      let [blocked, open]: [number, number] = [1, 1];
      do {
        blocked = open;
        open = Math.max(0, open - 1 / STEPS);
        share(open);
      } while (open > 0 && passes(posed.frames));
      let halted: readonly [Float64Array, Float64Array] = [laid, raised];
      for (let index: number = 0; index < HALVINGS; ++index) {
        const middle: number = (open + blocked) / 2;
        share(middle);
        if (passes(posed.frames)) blocked = middle;
        else [open, halted] = [middle, [laid, raised]];
      }
      [laid, raised] = halted;
    }
    for (const one of governed) values[one] = laid[one]!;
    for (let slot: number = 3 * start; slot < 3 * last + 3; ++slot) lifts[slot] = raised[slot]!;
    placeLinks(rig, values, posed.frames, start, last, lifts);
  };

  /** A point of the frame of the floor in the frame of a link that is placed there. */
  function placeIn(link: number, point: IAutoMovieVector3): IAutoMovieVector3 {
    return rotateVector(
      inverse(linkTurn(frames, link)),
      V.subtract(point, linkPlace(frames, link)),
    );
  }

  /** Lay values on the floor in place, place the points, and give the lifts that it took. */
  function lie(values: Float64Array): Float64Array {
    const lifts: Float64Array = new Float64Array(3 * links.length);
    const raise = (link: number, rise: number): void => {
      const { x, y, z } = V.scale(
        rotateVector(inverse(linkTurn(frames, links[link]!.parent)), normal),
        rise,
      );
      lifts[3 * link] = lifts[3 * link]! + x;
      lifts[3 * link + 1] = lifts[3 * link + 1]! + y;
      lifts[3 * link + 2] = lifts[3 * link + 2]! + z;
      place(values, lifts);
    };
    place(values, lifts);
    chain.forEach(({ link, coordinate, clearance }, index): void => {
      const height: number = heightAt(link);
      if (height < clearance) raise(link, clearance - height);
      const need: number = chain[index + 1]?.clearance ?? endClearance;
      if (heightAfter(index) >= need) return;
      const asked: number = values[coordinate]!;
      // Three angles give the constant, the cosine and the sine term, whatever the other axes do.
      const [level, quarter, back] = [0, 90, 180].map((angle): number => {
        values[coordinate] = angle;
        place(values, lifts);
        return heightAfter(index);
      }) as [number, number, number];
      const middle: number = (level + back) / 2;
      const cosine: number = (level - back) / 2;
      const sine: number = quarter - middle;
      const reach: number = hypotBinary64(cosine, sine);
      values[coordinate] = asked;
      if (reach > 0) {
        // Of the two angles at the clearance, take the one nearer to the pose.
        const peak: number = atan2Binary64(sine, cosine) * RAD2DEG;
        const half: number =
          acosBinary64(Math.min(1, Math.max(-1, (need - middle) / reach))) * RAD2DEG;
        const away: number = nearestCycle(asked - peak, 0, 360);
        const { least, most }: IAutoMovieRigRange = roomInSums(rig, coordinate, values);
        const stopped: number = asked - away + (away < 0 ? -half : half);
        values[coordinate] = Math.min(most, Math.max(least, stopped));
      }
      place(values, lifts);
    });
    skin(points);
    let rise: number = 0;
    points.forEach(({ share, limit }, index): void => {
      if (share !== 0) rise = Math.max(rise, (limit - under(places, 3 * index)) / share);
    });
    if (rise > 0) {
      raise(start, rise);
      skin(points);
    }
    return lifts;
  }

  /** Place the points on the frames of the links. */
  function skin(skinned: readonly Pick<IFloorPoint, "arms">[]): void {
    skinned.forEach(({ arms }, index): void => {
      let point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { link, arm, weight } of arms)
        point = V.addScaled(
          point,
          V.add(linkPlace(frames, link), rotateVector(linkTurn(frames, link), arm)),
          weight,
        );
      places.set([point.x, point.y, point.z], 3 * index);
    });
  }

  /** The link that carries the floor in the frame of the one that carries the ceiling. */
  function seatOf(world: ArrayLike<number>): {
    readonly turn: IAutoMovieQuaternion;
    readonly place: IAutoMovieVector3;
  } {
    if (roof < 0) return { turn: { x: 0, y: 0, z: 0, w: 1 }, place: { x: 0, y: 0, z: 0 } };
    const back: IAutoMovieQuaternion = inverse(linkTurn(world, roof));
    return {
      turn: multiply(back, linkTurn(world, carrier)),
      place: rotateVector(back, V.subtract(linkPlace(world, carrier), linkPlace(world, roof))),
    };
  }

  /** Whether a point that the chain carries passes the ceiling deeper than it does from rest. */
  function passes(world: ArrayLike<number>): boolean {
    const now = seatOf(world);
    const back: IAutoMovieQuaternion = inverse(seatAtRest.turn);
    const turn: IAutoMovieQuaternion = multiply(back, now.turn);
    const shift: IAutoMovieVector3 = rotateVector(back, V.subtract(now.place, seatAtRest.place));
    const clear = (from: Float64Array, index: number): number => {
      const { x, y, z } = V.add(shift, rotateVector(turn, linkPlaceAt(from, index)));
      return over!([x, y, z], 0);
    };
    return points.some(({ share }, index): boolean => {
      if (share < HELD) return false;
      const gap: number = clear(places, index);
      return gap < 0 && gap < clear(resting, index);
    });
  }
}

function linkPlaceAt(places: Float64Array, index: number): IAutoMovieVector3 {
  return { x: places[3 * index]!, y: places[3 * index + 1]!, z: places[3 * index + 2]! };
}
