import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { ISolidUnit } from "./ISolidUnit";

/** Place and attitude of a unit that is nowhere. */
const ORIGIN: readonly number[] = [0, 0, 0, 0, 0, 0, 1];

/** Outward rounding factor applied to finite speed upper bounds. */
const OUTWARD: number = 1 + 1e-12;

/** Maximum world pivot magnitude for subtracting two world link positions without cancellation. */
const MAX_SAFE_PIVOT: number = 1e12;

/**
 * Prepare units of solids over a time in which no body changes its holder.
 *
 * Each unit is a link of its own that rests on the real one. So the solids of one link that
 * something tells apart are tested apart. A unit whose body has no known way stands empty in the
 * world and says why.
 */
export function placeUnits(
  motion: IAutoMovieStagedMotion,
  units: readonly ISolidUnit[],
  interval: IAutoMovieMotionInterval,
): IPlacedUnits {
  const bodies: Int32Array = Int32Array.from(
    new Set(units.map(({ body }) => body)),
  );
  const travel = AutoMovieKinematicsLinkTravel.prepare({
    movement: { type: "motion", motion },
    bodies,
    interval,
  });
  const { first, jumps, knots, links, place, vary, bend } = travel.value;
  const count: number = links.length;
  const intervalStart: number =
    interval.start <= interval.end ? interval.start : interval.end;
  const intervalEnd: number =
    interval.start <= interval.end ? interval.end : interval.start;
  const parents: readonly number[] = units.map(
    ({ body, link }) => (first[body]! < 0 ? -1 : first[body]! + link),
  );
  const reason: string = travel.success ? "" : travel.errors[0]!.reason;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...links.map((link) => ({ ...link, solids: [] })),
      ...units.map(({ solids }, unit) => ({
        parent: parents[unit]!,
        line: null,
        solids: parents[unit]! < 0 ? [] : solids,
      })),
    ],
  });
  const secondBuf: Float64Array = new Float64Array(1);
  const fromBuf: Float64Array = new Float64Array(1);
  const toBuf: Float64Array = new Float64Array(1);
  const bentBuf: Float64Array = new Float64Array(4 * count);
  const varyBuf: Float64Array = new Float64Array(3 * count);
  const placeBuf: Float64Array = new Float64Array(7 * count);
  const centerBuf: Float64Array = new Float64Array(3);
  let hasBend: boolean = false;
  let lastBendFrom: number = 0;
  let lastBendTo: number = 0;
  let hasVary: boolean = false;
  let lastVaryFrom: number = 0;
  let lastVaryTo: number = 0;
  let hasPlace: boolean = false;
  let lastPlaceAt: number = 0;
  const balls: Float64Array = prepared.value.balls;
  const unitReach: Float64Array = new Float64Array(units.length);
  // Precompute exact local joint-frame translation length for every non-slide intra-body link
  // so ancestor lever accumulation stays sound even when intermediate world offsets cancel in binary64.
  const localTrans: Float64Array = new Float64Array(count).fill(-1);
  for (let b: number = 0; b < motion.bodies.length; ++b) {
    const startLink: number = first[b] ?? -1;
    if (startLink < 0) continue;
    const { rig } = motion.bodies[b]!;
    for (let li: number = 1; li < rig.links.length; ++li) {
      const slot: number = startLink + li;
      if (slot >= count) continue;
      const jointIdx: number = rig.links[li]!.joint;
      if (jointIdx < 0) continue;
      const declaredJoint = rig.rig.joints?.[jointIdx];
      if (!declaredJoint) continue;
      const hasSlide: boolean =
        declaredJoint.motion.type === "axes" &&
        declaredJoint.motion.axes.some((axis) => axis.motion === "slide");
      if (hasSlide) continue;
      const { x, y, z } = declaredJoint.frame.position;
      const dist: number = AutoMovieGeometryMath.hypot(x, y, z);
      if (dist >= 0 && dist < Infinity) localTrans[slot] = dist;
    }
  }
  for (let u: number = 0; u < units.length; ++u) {
    const off: number = 4 * (count + u);
    const r: number = balls[off + 3]!;
    if (r >= 0 && r < Infinity) {
      const bx: number = balls[off]!;
      const by: number = balls[off + 1]!;
      const bz: number = balls[off + 2]!;
      unitReach[u] = Math.sqrt(bx * bx + by * by + bz * bz) + r;
    } else {
      unitReach[u] = Infinity;
    }
  }
  const unitCount: number = units.length;
  const SPEED_CACHE_SLOTS: number = 8;
  const speedSlotFrom: Float64Array = new Float64Array(SPEED_CACHE_SLOTS);
  const speedSlotTo: Float64Array = new Float64Array(SPEED_CACHE_SLOTS);
  const speedSlotStamp: Int32Array = new Int32Array(SPEED_CACHE_SLOTS);
  const speedSlotJump: Uint8Array = new Uint8Array(SPEED_CACHE_SLOTS);
  const speedSlotValues: Float64Array[] = [];
  const speedSlotEpoch: Int32Array[] = [];
  let speedSlotCount: number = 0;
  let speedSlotNext: number = 0;
  let speedStampCounter: number = 0;
  let lastSpeedSlot: number = -1;

  const computeUnitSpeed = (
    unit: number,
    parent: number,
    from: number,
    to: number,
    jumped: boolean,
  ): number => {
    if (jumped) return Infinity;
    if (!hasBend || from !== lastBendFrom || to !== lastBendTo) {
      bend(from, to, bentBuf);
      hasBend = true;
      lastBendFrom = from;
      lastBendTo = to;
    }
    let still: boolean = true;
    for (let k: number = parent; k >= 0; k = links[k]!.parent) {
      const lin: number = bentBuf[4 * k]!;
      const ang: number = bentBuf[4 * k + 2]!;
      if (lin !== 0 || ang !== 0) {
        still = false;
        break;
      }
    }
    if (still) return 0;
    if (links[parent]!.parent < 0) {
      const lin: number = bentBuf[4 * parent]!;
      const ang: number = bentBuf[4 * parent + 2]!;
      if (!(lin >= 0 && lin < Infinity) || !(ang >= 0 && ang < Infinity))
        return Infinity;
      if (ang === 0) return lin * OUTWARD;
      const reach: number = unitReach[unit]!;
      if (!(reach >= 0 && reach < Infinity)) return Infinity;
      const bounded: number = (lin + ang * reach) * OUTWARD;
      return bounded >= 0 && bounded < Infinity ? bounded : Infinity;
    }
    // Articulated or carried chain: bound world-space surface speed along all ancestors.
    if (!(from < to)) return Infinity;
    const ballOff: number = 4 * (count + unit);
    const radius: number = balls[ballOff + 3]!;
    if (!(radius >= 0 && radius < Infinity)) return Infinity;
    if (!hasVary || from !== lastVaryFrom || to !== lastVaryTo) {
      fromBuf[0] = from;
      toBuf[0] = to;
      vary(fromBuf, toBuf, varyBuf);
      hasVary = true;
      lastVaryFrom = from;
      lastVaryTo = to;
    }
    if (!hasPlace || from !== lastPlaceAt) {
      fromBuf[0] = from;
      place(fromBuf, placeBuf);
      hasPlace = true;
      lastPlaceAt = from;
    }
    const baseOff: number = 7 * parent;
    const localBx: number = balls[ballOff]!;
    const localBy: number = balls[ballOff + 1]!;
    const localBz: number = balls[ballOff + 2]!;
    AutoMovieGeometryRotationVectorOperations.turnVector(
      placeBuf,
      baseOff + 3,
      localBx,
      localBy,
      localBz,
      centerBuf,
      0,
    );
    const rx: number = centerBuf[0]!;
    const ry: number = centerBuf[1]!;
    const rz: number = centerBuf[2]!;
    const basePx: number = placeBuf[baseOff]!;
    const basePy: number = placeBuf[baseOff + 1]!;
    const basePz: number = placeBuf[baseOff + 2]!;
    let speed: number = 0;
    let inner: number = 0;
    let chainMaxCoord: number = Math.max(
      Math.abs(basePx),
      Math.abs(basePy),
      Math.abs(basePz),
    );
    let chainRoundoff: number =
      16 * Number.EPSILON * (Math.abs(basePx) + Math.abs(basePy) + Math.abs(basePz));
    let localLever: number = AutoMovieGeometryMath.hypot(localBx, localBy, localBz);
    for (let k: number = parent; k >= 0; k = links[k]!.parent) {
      const at: number = 7 * k;
      const pkx: number = placeBuf[at]!;
      const pky: number = placeBuf[at + 1]!;
      const pkz: number = placeBuf[at + 2]!;
      const kMax: number = Math.max(Math.abs(pkx), Math.abs(pky), Math.abs(pkz));
      if (kMax > chainMaxCoord) chainMaxCoord = kMax;
      if (k !== parent)
        chainRoundoff +=
          16 * Number.EPSILON * (Math.abs(pkx) + Math.abs(pky) + Math.abs(pkz));
      const lin: number = bentBuf[4 * k]!;
      const ang: number = bentBuf[4 * k + 2]!;
      const slide: number = varyBuf[3 * k]!;
      const turn: number = varyBuf[3 * k + 1]!;
      const offset: number = varyBuf[3 * k + 2]!;
      if (
        !(lin >= 0 && lin < Infinity) ||
        !(ang >= 0 && ang < Infinity) ||
        !(slide >= 0 && slide < Infinity) ||
        !(turn >= 0 && turn < Infinity) ||
        !(offset >= 0 && offset < Infinity)
      )
        return Infinity;
      if (ang > 0 || turn > 0) {
        let d0: number;
        if (k === parent) {
          // Direct local ball-center lever avoids adding/subtracting world pivot `baseP`
          // (immune to binary64 cancellation even at `2^53` world coordinates).
          d0 = AutoMovieGeometryMath.hypot(localBx, localBy, localBz);
        } else if (chainMaxCoord < MAX_SAFE_PIVOT) {
          const dx: number = basePx - pkx + rx;
          const dy: number = basePy - pky + ry;
          const dz: number = basePz - pkz + rz;
          const worldBound: number =
            AutoMovieGeometryMath.hypot(dx, dy, dz) +
            chainRoundoff +
            4 * Number.EPSILON * (Math.abs(rx) + Math.abs(ry) + Math.abs(rz));
          d0 = localLever < Infinity ? Math.min(worldBound, localLever) : worldBound;
        } else {
          // Intermediate world coordinates exceeded `MAX_SAFE_PIVOT` (e.g. `+2^53, +1, -2^53`
          // cancellation): rely solely on outward-rounded local lever accumulation, or `Infinity`.
          d0 = localLever;
        }
        if (!(d0 >= 0 && d0 < Infinity)) return Infinity;
        const lever: number = d0 + inner + offset;
        if (ang > 0) speed += ang * (lever + radius);
        if (turn > 0) inner += turn * lever;
      }
      speed += lin;
      inner += slide;
      // Advance outward-rounded local lever bound across the joint step from `k` to its parent.
      if (localLever < Infinity) {
        const step: number = localTrans[k]!;
        localLever =
          step >= 0
            ? localLever * (1 + 4 * Number.EPSILON) + step * (1 + 4 * Number.EPSILON)
            : Infinity;
      }
    }
    const bounded: number = speed * OUTWARD;
    return bounded >= 0 && bounded < Infinity ? bounded : Infinity;
  };

  const maxSpeed = (unit: number, from: number, to: number): number => {
    if (unit < 0 || unit >= unitCount) return 0;
    const parent: number = parents[unit]!;
    if (parent < 0) return 0;
    if (!(from <= to) || from < intervalStart || to > intervalEnd)
      return Infinity;
    let slot: number = -1;
    if (
      lastSpeedSlot >= 0 &&
      speedSlotFrom[lastSpeedSlot] === from &&
      speedSlotTo[lastSpeedSlot] === to
    ) {
      slot = lastSpeedSlot;
    } else {
      for (let s: number = 0; s < speedSlotCount; ++s) {
        if (speedSlotFrom[s] === from && speedSlotTo[s] === to) {
          slot = s;
          break;
        }
      }
      if (slot < 0) {
        if (speedSlotCount < SPEED_CACHE_SLOTS) {
          slot = speedSlotCount++;
          speedSlotValues.push(new Float64Array(unitCount));
          speedSlotEpoch.push(new Int32Array(unitCount));
        } else {
          slot = speedSlotNext;
          speedSlotNext = (speedSlotNext + 1) % SPEED_CACHE_SLOTS;
        }
        if (speedStampCounter >= 0x7ffffffe) {
          for (let s: number = 0; s < speedSlotCount; ++s)
            speedSlotEpoch[s]!.fill(0);
          speedStampCounter = 0;
        }
        const stamp: number = ++speedStampCounter;
        speedSlotFrom[slot] = from;
        speedSlotTo[slot] = to;
        speedSlotStamp[slot] = stamp;
        speedSlotJump[slot] = hasJumpInside(jumps, from, to) ? 1 : 0;
      }
      lastSpeedSlot = slot;
    }
    const stamp: number = speedSlotStamp[slot]!;
    const epochs: Int32Array = speedSlotEpoch[slot]!;
    const values: Float64Array = speedSlotValues[slot]!;
    if (epochs[unit] === stamp) return values[unit]!;
    const result: number = computeUnitSpeed(
      unit,
      parent,
      from,
      to,
      speedSlotJump[slot] === 1,
    );
    values[unit] = result;
    epochs[unit] = stamp;
    return result;
  };
  return {
    bodies: prepared.value,
    slots: units.map((_, unit) => count + unit),
    missing: parents.map((parent) => (parent < 0 ? reason : null)),
    knots,
    maxSpeed,
    place: (second, out) => {
      secondBuf[0] = second;
      place(secondBuf, out);
      if (count > 0 && (second < intervalEnd || intervalStart === intervalEnd)) {
        placeBuf.set(out.subarray(0, 7 * count));
        hasPlace = true;
        lastPlaceAt = second;
      }
      for (let unit: number = 0; unit < parents.length; ++unit) {
        const parent: number = parents[unit]!;
        if (parent < 0) out.set(ORIGIN, 7 * (count + unit));
        else out.copyWithin(7 * (count + unit), 7 * parent, 7 * parent + 7);
      }
    },
  };
}

/** Whether any rising jump instant lies strictly inside `(from, to)`. */
function hasJumpInside(
  jumps: Float64Array,
  from: number,
  to: number,
): boolean {
  let lo: number = 0;
  let hi: number = jumps.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (jumps[mid]! <= from) lo = mid + 1;
    else hi = mid;
  }
  return lo < jumps.length && jumps[lo]! < to;
}
