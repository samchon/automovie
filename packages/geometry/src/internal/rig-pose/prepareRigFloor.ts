import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieRigJoint,
  IAutoMovieRigRange,
  IAutoMovieSkinFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import {
  acosBinary64,
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
} from "../binary64/binary64Operations";
import { searchBracketedCrossing } from "../numeric-search/bracketedSearch/searchBracketedCrossing";
import { multiplyTurns } from "../rotation-vector/multiplyTurns";
import { turnOfVector } from "../rotation-vector/turnOfVector";
import { turnVector } from "../rotation-vector/turnVector";
import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import type { INumberedRig } from "./INumberedRig";
import type { IPosedRig } from "./IPosedRig";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { placeLinks } from "./placeLinks";
import { prepareFloorSurface } from "./prepareFloorSurface";
import { roomInSums } from "./roomInSums";

/**
 * Prepare the stop of a chain of links on a floor and under a ceiling.
 *
 * From the first link on, one whose origin came too low rises along the normal, and a turn that
 * carries the next one too low goes back to the angle at which that one comes to its clearance.
 * The height of the next one is `A + B cos(delta) + C sin(delta)` computed analytically from the
 * joint's pivot and world rotation axis via Rodrigues' formula, so the angle has a closed form
 * without test-angle forward-kinematics sweeps.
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
 * not hold it. Steps back from the full pose bracket that share, and a root search on the room narrows it.
 *
 * The floor is continuous in the pose, and the rig at rest is unchanged. A halt is continuous
 * while its opening stays the last one on the way.
 *
 * @param rest The rig at rest.
 * @param numberOf The reader of the names of this rig.
 * @returns The stop of a pose, which changes its values, its lifts and its frames in place, or
 *   `null` when the rig lacks what the floor names.
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): from the root on, each
 *   far end leaves the plane by its radius and keeps its length
 * @reference [Box2D](https://github.com/erincatto/box2d): the share of a sweep at which
 *   two shapes meet, found by root finding on their separation
 */
export function prepareRigFloor(
  rig: INumberedRig,
  rest: IPosedRig,
  floor: IAutoMovieSkinFloor,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
): ((posed: IPosedRig, lifts: Float64Array) => void) | null {
  const { links, coordinates } = rig;
  const turns: readonly number[] = floor.chain.map(({ coordinate }) =>
    numberOf(coordinate),
  );
  if (turns.some((one) => one < 0 || coordinates[one]!.motion !== "turn"))
    return null;
  const start: number = coordinates[turns[0]!]!.link;
  const { parent: carrier, last } = links[start]!;
  const linkIndex: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, index) => [id, index]),
  );
  const linkOf = (id: string): number => linkIndex.get(id) ?? -1;
  const roof: number = floor.ceiling ? linkOf(floor.ceiling.link) : -1;
  if (floor.ceiling && roof < 0) return null;
  const inChain = (link: number): boolean => link >= start && link <= last;
  if (
    floor.points.some((point) =>
      point.links.some((id) => {
        const link: number = linkOf(id);
        return link !== carrier && !inChain(link);
      }),
    )
  )
    return null;

  const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(floor.normal);
  const under = prepareFloorSurface(floor);
  const over = floor.ceiling ? prepareFloorSurface(floor.ceiling) : null;
  /** Coordinates of the chain and of all that hangs on it. */
  const governed: readonly number[] = coordinates.flatMap(({ link }, number) =>
    inChain(link) ? [number] : [],
  );
  // The links are placed in the frame of the one that carries the floor.
  const frames: Float64Array = new Float64Array(7 * links.length);
  frames[7 * carrier + 6] = 1;
  const heightOf = (point: IAutoMovieVector3): number => AutoMovieGeometryVector3.dot(normal, point) -
    floor.offset;
  const heightAt = (link: number): number => heightOf(linkPlace(frames, link));

  placeLinks(rig, rest.values, frames, start, last);
  const chain: readonly IChainLink[] = floor.chain.map(
    ({ clearance }, index): IChainLink => {
      const coordinate: number = turns[index]!;
      const { link } = coordinates[coordinate]!;
      return {
        link,
        coordinate,
        clearance: Math.min(clearance, heightAt(link)),
      };
    },
  );
  const tip: number = chain.at(-1)!.link;
  const tail: IAutoMovieVector3 = placeIn(tip, floor.end.position);
  /** Target point carried by the turn of a member of the chain: the next link origin, or the end. */
  const targetPointAfter = (index: number): IAutoMovieVector3 => {
    const next: IChainLink | undefined = chain[index + 1];
    return next
      ? linkPlace(frames, next.link)
      : AutoMovieGeometryVector3.add(linkPlace(frames, tip), rotateVector(linkTurn(frames, tip), tail));
  };
  /** Height of what the turn of a member of the chain carries: the next one, or the end. */
  const heightAfter = (index: number): number => heightOf(
    targetPointAfter(index),
  );
  const endClearance: number = Math.min(
    floor.end.clearance,
    heightAfter(chain.length - 1),
  );
  const drafts = floor.points.map(({ position, links: ids, weights }) => {
    const arms = ids.map((id, slot) => {
      const link: number = linkOf(id);
      return {
        link,
        arm: placeIn(link, position),
        weight: weights[slot]!,
      };
    });
    return {
      arms,
      share: arms.reduce(
        (sum, { link, weight }) => sum + (link === carrier ? 0 : weight),
        0,
      ),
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

  // Reusable scratch buffers to avoid per-frame typed-array allocations in `lie` and ceiling search.
  const laidScratch: Float64Array = new Float64Array(rest.values.length);
  const liftsScratch: Float64Array = new Float64Array(3 * links.length);
  const haltedLaid: Float64Array = new Float64Array(rest.values.length);
  const haltedLifts: Float64Array = new Float64Array(3 * links.length);
  const pivotAttitude: Float64Array = new Float64Array(4);
  const pivotTurn: Float64Array = new Float64Array(4);
  const pivotPlace: Float64Array = new Float64Array(3);
  const pivotStep: Float64Array = new Float64Array(3);
  const axisWorldBuf: Float64Array = new Float64Array(3);
  const ceilingPoint: Float64Array = new Float64Array(3);

  return (posed, lifts): void => {
    const { values } = posed;
    if (governed.every((one) => values[one] === rest.values[one])) return;
    laidScratch.set(values);
    lie(laidScratch, liftsScratch);
    let finalLaid: Float64Array = laidScratch;
    let finalLifts: Float64Array = liftsScratch;
    const room: (() => number) | null = over && prepareRoom(over, posed.frames);
    let spare: number = room === null ? 0 : room();
    if (room !== null && spare < 0) {
      /** Lay the pose at a share of the way. One that stays clear is kept until a later one does. */
      const share = (part: number): number => {
        laidScratch.set(values);
        for (const one of governed)
          laidScratch[one] =
            rest.values[one]! + part * (values[one]! -
            rest.values[one]!);
        lie(laidScratch, liftsScratch);
        const left: number = room();
        if (left >= 0 || part === 0) {
          haltedLaid.set(laidScratch);
          haltedLifts.set(liftsScratch);
        }
        return left;
      };
      let [blocked, open]: [number, number] = [1, 1];
      let beyond: number = spare;
      do {
        [blocked, beyond] = [open, spare];
        open = Math.max(0, open - 1 / STEPS);
        spare = share(open);
      } while (open > 0 && spare < 0);
      if (spare >= 0)
        searchBracketedCrossing<never>({
          f: (part) => ({ success: true, value: share(part) }),
          low: open,
          high: blocked,
          known: { low: spare, high: beyond },
          past: (left) => left < 0,
          tolerance: WIDTH,
        });
      finalLaid = haltedLaid;
      finalLifts = haltedLifts;
    }
    for (const one of governed) values[one] = finalLaid[one]!;
    for (let slot: number = 3 *
      start; slot < 3 * last + 3; ++slot)
      lifts[slot] = finalLifts[slot]!;
    placeLinks(rig, values, posed.frames, start, last, lifts);
  };

  /** A point of the frame of the floor in the frame of a link that is placed there. */
  function placeIn(link: number, point: IAutoMovieVector3): IAutoMovieVector3 {
    return rotateVector(
      inverse(linkTurn(frames, link)),
      AutoMovieGeometryVector3.subtract(point, linkPlace(frames, link)),
    );
  }

  /**
   * Compute exact Rodrigues pivot and unit world axis right before `coordinate` rotates on `link`,
   * matching `placeLinks`'s exact axis application order. Returns `false` only for ball swing axes
   * (whose combined rotation vector is not a pure single-axis turn).
   */
  function preAxisPivot(
    link: number,
    coordinate: number,
    values: Float64Array,
    lifts: Float64Array,
  ): boolean {
    const info = links[link]!;
    const jointDef: IAutoMovieRigJoint = rig.rig.joints![info.joint]!;
    const axisIdx: number = coordinate - info.first;
    if (jointDef.motion.type === "ball" && axisIdx < 2) return false;
    const base: number = 7 * info.parent;
    pivotPlace[0] = frames[base]!;
    pivotPlace[1] = frames[base + 1]!;
    pivotPlace[2] = frames[base + 2]!;
    turnVector(
      frames,
      base + 3,
      jointDef.frame.position.x + lifts[3 * link]!,
      jointDef.frame.position.y + lifts[3 * link + 1]!,
      jointDef.frame.position.z + lifts[3 * link + 2]!,
      pivotStep,
      0,
    );
    pivotPlace[0] = pivotPlace[0]! + pivotStep[0]!;
    pivotPlace[1] = pivotPlace[1]! + pivotStep[1]!;
    pivotPlace[2] = pivotPlace[2]! + pivotStep[2]!;
    pivotTurn[0] = jointDef.frame.rotation.x;
    pivotTurn[1] = jointDef.frame.rotation.y;
    pivotTurn[2] = jointDef.frame.rotation.z;
    pivotTurn[3] = jointDef.frame.rotation.w;
    multiplyTurns(frames, base + 3, pivotTurn, 0, pivotAttitude, 0);
    if (jointDef.motion.type === "axes") {
      for (let j: number = 0; j < axisIdx; ++j) {
        const ax = jointDef.motion.axes[j]!;
        const v: number = values[info.first + j]!;
        if (ax.motion === "turn") {
          const angle: number = DEG2RAD * v;
          turnOfVector(
            angle * ax.direction.x,
            angle * ax.direction.y,
            angle * ax.direction.z,
            pivotTurn,
            0,
          );
          multiplyTurns(pivotAttitude, 0, pivotTurn, 0, pivotAttitude, 0);
        } else {
          turnVector(
            pivotAttitude,
            0,
            v * ax.direction.x,
            v * ax.direction.y,
            v * ax.direction.z,
            pivotStep,
            0,
          );
          pivotPlace[0] = pivotPlace[0]! + pivotStep[0]!;
          pivotPlace[1] = pivotPlace[1]! + pivotStep[1]!;
          pivotPlace[2] = pivotPlace[2]! + pivotStep[2]!;
        }
      }
      const dir = jointDef.motion.axes[axisIdx]!.direction;
      turnVector(pivotAttitude, 0, dir.x, dir.y, dir.z, axisWorldBuf, 0);
      return true;
    }
    // Ball joint twist axis (`axisIdx === 2`) applied after swing.
    const { axis, side } = jointDef.motion;
    const sx: number = values[info.first]!;
    const sy: number = values[info.first + 1]!;
    turnOfVector(
      DEG2RAD * (sx * side.x + sy * (axis.y * side.z - axis.z * side.y)),
      DEG2RAD * (sx * side.y + sy * (axis.z * side.x - axis.x * side.z)),
      DEG2RAD * (sx * side.z + sy * (axis.x * side.y - axis.y * side.x)),
      pivotTurn,
      0,
    );
    multiplyTurns(pivotAttitude, 0, pivotTurn, 0, pivotAttitude, 0);
    turnVector(pivotAttitude, 0, axis.x, axis.y, axis.z, axisWorldBuf, 0);
    return true;
  }

  /** Lay values on the floor in place, place the points, and write the lifts that it took. */
  function lie(values: Float64Array, lifts: Float64Array): void {
    lifts.fill(0, 3 * start, 3 * last + 3);
    /** The last link that stands where the values so far put it. Those behind it wait until they are read. */
    let placed: number = start - 1;
    const placeTo = (link: number): void => {
      if (link <= placed) return;
      placeLinks(rig, values, frames, placed + 1, link, lifts);
      placed = link;
    };
    /** Move a link with all that hangs on it along the normal, which turns none of them. */
    const raise = (link: number, rise: number): void => {
      const { x, y, z } = AutoMovieGeometryVector3.scale(
        rotateVector(inverse(linkTurn(frames, links[link]!.parent)), normal),
        rise,
      );
      lifts[3 * link] = lifts[3 * link]! + x;
      lifts[3 * link + 1] = lifts[3 * link + 1]! + y;
      lifts[3 * link + 2] = lifts[3 * link + 2]! + z;
      const end: number = 7 * Math.min(placed, links[link]!.last);
      for (let at: number = 7 * link; at <= end; at += 7) {
        frames[at] = frames[at]! + rise * normal.x;
        frames[at + 1] = frames[at + 1]! + rise * normal.y;
        frames[at + 2] = frames[at + 2]! + rise * normal.z;
      }
    };
    chain.forEach(({ link, coordinate, clearance }, index): void => {
      placeTo(link);
      const height: number = heightAt(link);
      if (height < clearance) raise(link, clearance - height);
      const need: number = chain[index + 1]?.clearance ?? endClearance;
      const carried: number = chain[index + 1]?.link ?? tip;
      placeTo(carried);
      const target: IAutoMovieVector3 = targetPointAfter(index);
      if (heightOf(target) >= need) return;
      const asked: number = values[coordinate]!;
      let middle: number;
      let reach: number;
      let away: number;
      if (preAxisPivot(link, coordinate, values, lifts)) {
        // Exact analytical Rodrigues form: height(asked + delta) = middle + bd cos(delta) + cd sin(delta).
        const ux: number = axisWorldBuf[0]!;
        const uy: number = axisWorldBuf[1]!;
        const uz: number = axisWorldBuf[2]!;
        const uLen: number = hypotBinary64(ux, uy, uz);
        const invU: number = uLen > 0 ? 1 / uLen : 0;
        const ax: number = ux * invU;
        const ay: number = uy * invU;
        const az: number = uz * invU;
        const rx: number = target.x - pivotPlace[0]!;
        const ry: number = target.y - pivotPlace[1]!;
        const rz: number = target.z - pivotPlace[2]!;
        const rDotU: number = rx * ax + ry * ay + rz * az;
        const parX: number = ax * rDotU;
        const parY: number = ay * rDotU;
        const parZ: number = az * rDotU;
        const perpX: number = rx - parX;
        const perpY: number = ry - parY;
        const perpZ: number = rz - parZ;
        const crossX: number = ay * rz - az * ry;
        const crossY: number = az * rx - ax * rz;
        const crossZ: number = ax * ry - ay * rx;
        middle =
          normal.x * (pivotPlace[0]! + parX) +
          normal.y * (pivotPlace[1]! + parY) +
          normal.z * (pivotPlace[2]! + parZ) -
          floor.offset;
        const bd: number = normal.x * perpX + normal.y * perpY + normal.z * perpZ;
        const cd: number = normal.x * crossX + normal.y * crossY + normal.z * crossZ;
        reach = hypotBinary64(bd, cd);
        const deltaPeak: number = atan2Binary64(cd, bd) * RAD2DEG;
        away = nearestCycle(-deltaPeak, 0, 360);
      } else {
        // Fallback for non-single-axis ball swing coordinates.
        const [level, quarter, back] = [0, 90, 180].map((angle): number => {
          values[coordinate] = angle;
          placed = Math.min(placed, link - 1);
          placeTo(carried);
          return heightAfter(index);
        }) as [number, number, number];
        middle = (level + back) / 2;
        const cosine: number = (level - back) / 2;
        const sine: number = quarter - middle;
        reach = hypotBinary64(cosine, sine);
        const peak: number = atan2Binary64(sine, cosine) * RAD2DEG;
        away = nearestCycle(asked - peak, 0, 360);
        values[coordinate] = asked;
      }
      if (reach > 0) {
        // Intersect both periodic root families (peak ± half + 360k) with [least, most]
        // before choosing the legal root nearest to `asked`.
        const ratio: number = (need - middle) / reach;
        const { least, most }: IAutoMovieRigRange = roomInSums(rig, coordinate, values);
        const peak: number = asked - away;
        let chosen: number | undefined;
        if (ratio <= 1) {
          const half: number =
            acosBinary64(Math.max(-1, ratio)) * RAD2DEG;
          let bestDist: number = Infinity;
          for (const baseRoot of [peak - half, peak + half]) {
            const kMin: number = Math.ceil((least - baseRoot) / 360);
            const kMax: number = Math.floor((most - baseRoot) / 360);
            if (kMin > kMax) continue;
            const kNear: number = (asked - baseRoot) / 360;
            const kLow: number = Math.min(kMax, Math.max(kMin, Math.floor(kNear)));
            const kHigh: number = Math.min(kMax, Math.max(kMin, Math.ceil(kNear)));
            for (const k of kLow === kHigh ? [kLow] : [kLow, kHigh]) {
              const cand: number = Math.min(most, Math.max(least, baseRoot + 360 * k));
              const dist: number = Math.abs(cand - asked);
              if (dist < bestDist) {
                bestDist = dist;
                chosen = cand;
              }
            }
          }
        }
        if (chosen === undefined) {
          // No clearance root lies inside [least, most]: choose the legal angle maximizing height.
          const fallbacks: number[] = [least, most];
          const kPeakMin: number = Math.ceil((least - peak) / 360);
          const kPeakMax: number = Math.floor((most - peak) / 360);
          if (kPeakMin <= kPeakMax) {
            const kPeak: number = Math.min(
              kPeakMax,
              Math.max(kPeakMin, Math.round((asked - peak) / 360)),
            );
            fallbacks.push(Math.min(most, Math.max(least, peak + 360 * kPeak)));
          }
          let bestHeight: number = -Infinity;
          let bestDist: number = Infinity;
          for (const cand of fallbacks) {
            const h: number = cosBinary64((cand - peak) * DEG2RAD);
            const d: number = Math.abs(cand - asked);
            if (h > bestHeight || (h === bestHeight && d < bestDist)) {
              bestHeight = h;
              bestDist = d;
              chosen = cand;
            }
          }
        }
        values[coordinate] = chosen!;
      }
      placed = Math.min(placed, link - 1);
    });
    placeTo(last);
    skin(points);
    let rise: number = 0;
    points.forEach(({ share, limit }, index): void => {
      if (share !== 0)
        rise = Math.max(rise, (limit - under(places, 3 * index)) / share);
    });
    if (rise > 0) {
      raise(start, rise);
      if (over !== null) skin(points);
    }
  }

  /** Place the points on the frames of the links. */
  function skin(skinned: readonly Pick<IFloorPoint, "arms">[]): void {
    skinned.forEach(({ arms }, index): void => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (const { link, arm, weight } of arms) {
        const rotated: IAutoMovieVector3 = rotateVector(
          linkTurn(frames, link),
          arm,
        );
        const base: number = 7 * link;
        x += (frames[base]! + rotated.x) * weight;
        y += (frames[base + 1]! + rotated.y) * weight;
        z += (frames[base + 2]! + rotated.z) * weight;
      }
      places[3 * index] = x;
      places[3 * index + 1] = y;
      places[3 * index + 2] = z;
    });
  }

  /** The link that carries the floor in the frame of the one that carries the ceiling. */
  function seatOf(world: ArrayLike<number>): {
    readonly turn: IAutoMovieQuaternion;
    readonly place: IAutoMovieVector3;
  } {
    if (roof < 0)
      return { turn: { x: 0, y: 0, z: 0, w: 1 }, place: { x: 0, y: 0, z: 0 } };
    const back: IAutoMovieQuaternion = inverse(linkTurn(world, roof));
    return {
      turn: multiply(back, linkTurn(world, carrier)),
      place: rotateVector(
        back,
        AutoMovieGeometryVector3.subtract(linkPlace(world, carrier), linkPlace(world, roof)),
      ),
    };
  }

  /**
   * Prepare the room under the ceiling, which stands still while the chain is laid.
   *
   * @returns The least room of a point that the chain carries, below 0 where one passes the ceiling
   *   deeper than it does from rest.
   */
  function prepareRoom(
    ceiling: (places: ArrayLike<number>, at: number) => number,
    world: ArrayLike<number>,
  ): () => number {
    const now = seatOf(world);
    const back: IAutoMovieQuaternion = inverse(seatAtRest.turn);
    const turn: IAutoMovieQuaternion = multiply(back, now.turn);
    const shift: IAutoMovieVector3 = rotateVector(
      back,
      AutoMovieGeometryVector3.subtract(now.place, seatAtRest.place),
    );
    const clear = (from: Float64Array, index: number): number => {
      const { x, y, z } = AutoMovieGeometryVector3.add(
        shift,
        rotateVector(turn, linkPlaceAt(from, index)),
      );
      ceilingPoint[0] = x;
      ceilingPoint[1] = y;
      ceilingPoint[2] = z;
      return ceiling(ceilingPoint, 0);
    };
    const held = points.flatMap(({ share }, index) => share < HELD
      ? []
      : [{ index, limit: Math.min(0, clear(resting, index)) }]);
    return () =>
      held.reduce(
        (least, { index, limit }) => Math.min(least, clear(places, index) - limit),
        Infinity,
      );
  }
}

/** Steps back from the full pose, each 1/16 of the way, that look for an opening. */
const STEPS: number = 16;

/** Share of the way to which the halt is told. */
const WIDTH: number = 1 / 4_096;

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

function linkPlaceAt(places: Float64Array, index: number): IAutoMovieVector3 {
  return {
    x: places[3 * index]!,
    y: places[3 * index + 1]!,
    z: places[3 * index + 2]!,
  };
}
