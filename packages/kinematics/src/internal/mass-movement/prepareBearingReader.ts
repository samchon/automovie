import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBearingReader } from "./IBearingReader";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import type { IMassLoad } from "./IMassLoad";
import type { IRegionReserve } from "./IRegionReserve";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { isLimitedContact } from "./isLimitedContact";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Prepare the reserve of loads on contacts that rest.
 *
 * On one level plane without limits the place where the whole load presses is compared
 * with the hull of all corners. A turn about the upright through that place is given by
 * friction: each corner pushes sideways by its part of the weight times its distance, so
 * the pushes sum to a pure turn. Its greatest size grows with the greatest spread of the
 * weight over the corners, which is a concave function of the place. So where that turn
 * takes a part of it, the same part of the reserve is taken off, and what is left holds.
 *
 * Every other load is asked of the support itself.
 */
export function prepareBearingReader(
  contacts: readonly AutoMovieKinematicsMassSupport.IContact[],
  gravity: Vector,
  tolerance: number,
  testFeasible?: (question: IBearingQuestion, line: ILevelPoint) => boolean,
): IBearingReader {
  const fall: number = V.length(gravity);
  const level: ILevelFrame = prepareLevelFrame(
    fall > 0 ? V.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 },
  );
  const isPlainContact = ({
    normal,
    share,
    force,
    most,
    pull,
    friction,
    slides,
    passes,
  }: AutoMovieKinematicsMassSupport.IContact): boolean =>
    normal !== null &&
    !slides &&
    !passes &&
    level.enter(normal).y >= 1 - ROUNDING &&
    share === null &&
    force === null &&
    most === null &&
    (pull ?? 0) === 0 &&
    friction !== null;
  const allowsZeroForce = ({
    share,
    force,
    passes,
  }: AutoMovieKinematicsMassSupport.IContact): boolean =>
    share === null &&
    force === null &&
    (!passes || (passes.least <= 0 && passes.most >= 0));
  const places: readonly (ILoadPlace & { readonly y: number })[] = contacts.flatMap(
    ({ corners }, index) =>
      corners.map((corner) => ({ ...level.enter(corner), bearers: [index] })),
  );
  const near: number = ROUNDING * Math.max(...places.map(V.length));
  const height: number = places[0]!.y;
  const plain: boolean = fall > 0 && places.every(({ y }) => Math.abs(y - height) <= near) &&
    contacts.every(isPlainContact);
  const region: ILoadRegion | null = plain
    ? boundLoadPlaces(places, near)
    : null;
  const rough: readonly number[] = contacts.map(
    ({ friction }) => friction ?? 0,
  );
  const minRough: number = rough.length > 0 ? Math.min(...rough) : 0;
  const maxRough: number = rough.length > 0 ? Math.max(...rough) : 0;
  // All corners lie in a circle of this length over the root of 3 (Jung, 1901), so no friction turns by more.
  const wide: number = Math.max(
    0,
    ...(region?.corners ?? []).flatMap((a) => region!.corners.map((b) => AutoMovieGeometryMath.hypot(a.x - b.x, a.z - b.z))),
  );
  const maxTwistFactor: number = (maxRough * wide) / Math.sqrt(3);

  // When not all contacts are plain, build an optional monotone plain-subset certificate:
  // if every non-plain contact permits zero force, feasibility of the plain subset guarantees
  // feasibility of the full contact set (reserve >= subsetReserve >= 0) without any LP solve.
  let plainSubset: {
    readonly region: ILoadRegion;
    readonly height: number;
    readonly near: number;
    readonly minRough: number;
    readonly maxTwistFactor: number;
    readonly wide: number;
    readonly rough: readonly number[];
  } | null = null;
  if (!plain && fall > 0) {
    const sub: AutoMovieKinematicsMassSupport.IContact[] = [];
    let othersAllowZero: boolean = true;
    for (const contact of contacts) {
      if (isPlainContact(contact)) sub.push(contact);
      else if (!allowsZeroForce(contact)) {
        othersAllowZero = false;
        break;
      }
    }
    if (othersAllowZero && sub.length > 0) {
      const subPlaces = sub.flatMap(({ corners }, index) =>
        corners.map((corner) => ({ ...level.enter(corner), bearers: [index] })),
      );
      if (subPlaces.length > 0) {
        const subNear: number = ROUNDING * Math.max(...subPlaces.map(V.length));
        const subHeight: number = subPlaces[0]!.y;
        if (subPlaces.every(({ y }) => Math.abs(y - subHeight) <= subNear)) {
          const subRegion: ILoadRegion = boundLoadPlaces(subPlaces, subNear);
          const subRough: readonly number[] = sub.map(
            ({ friction }) => friction ?? 0,
          );
          const subMin: number = Math.min(...subRough);
          const subMax: number = Math.max(...subRough);
          const subWide: number = Math.max(
            0,
            ...subRegion.corners.flatMap((a) =>
              subRegion.corners.map((b) => AutoMovieGeometryMath.hypot(a.x - b.x, a.z - b.z)),
            ),
          );
          plainSubset = {
            region: subRegion,
            height: subHeight,
            near: subNear,
            minRough: subMin,
            maxTwistFactor: (subMax * subWide) / Math.sqrt(3),
            wide: subWide,
            rough: subRough,
          };
        }
      }
    }
  }

  // Closure-owned 1-entry cache for non-plain resting contacts when (force, twist, height) repeat.
  const limited: boolean = contacts.some(isLimitedContact);
  const up: Vector = fall > 0
    ? V.scale(gravity, -1 / fall)
    : { x: 0, y: 1, z: 0 };
  let cachedAsk: {
    readonly fx: number;
    readonly fy: number;
    readonly fz: number;
    readonly twist: number;
    readonly height: number;
    readonly frame: ILevelFrame;
    readonly region: ILoadRegion;
  } | null = null;

  function ask(
    { force, moment }: IMassLoad,
    about: Vector,
    exact: boolean,
  ): IAutoMovieStagingResult<number> {
    const length: number = V.length(force);
    if (length > 0) {
      const along: Vector = V.scale(force, 1 / length);
      const twist: number = V.dot(moment, along);
      const shift: Vector = V.scale(V.cross(force, moment), 1 / (length * length));
      const frame: ILevelFrame = prepareLevelFrame(
        V.dot(force, up) <= ROUNDING * length ? along : up,
      );
      const line: Vector = frame.enter(V.add(about, shift));
      if (
        cachedAsk !== null &&
        Object.is(cachedAsk.fx, force.x) &&
        Object.is(cachedAsk.fy, force.y) &&
        Object.is(cachedAsk.fz, force.z) &&
        Object.is(cachedAsk.twist, twist) &&
        Object.is(cachedAsk.height, line.y)
      ) {
        if (!cachedAsk.region.bears) return { success: true, value: -Infinity };
        const centre: Vector = cachedAsk.frame.enter(about);
        const askNear: number = ROUNDING *
          Math.max(
            V.length(centre),
            ...contacts.flatMap(({ corners }) =>
              corners.map((corner) => {
                const c: Vector = cachedAsk!.frame.enter(corner);
                return V.length(c) + V.distance(c, centre);
              }),
            ),
          );
        return {
          success: true,
          value: measureRegionReserve(cachedAsk.region, line, askNear).reserve,
        };
      }
      // Compute the region directly and cache it for identical subsequent (force, twist, height) queries.
      const turned: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
        (contact) => ({
          ...contact,
          corners: contact.corners.map(frame.enter),
          normal: contact.normal && frame.enter(contact.normal),
          ...(contact.slides ? { slides: { ...contact.slides, against: frame.enter(contact.slides.against) } } : {}),
          ...(contact.passes ? { passes: { ...contact.passes, along: frame.enter(contact.passes.along) } } : {}),
        }),
      );
      const centre: Vector = frame.enter(about);
      const askNear: number = ROUNDING *
        Math.max(
          V.length(centre),
          ...turned.flatMap(({ corners }) =>
            corners.map((corner) => V.length(corner) + V.distance(corner, centre)),
          ),
        );
      const question: IBearingQuestion = {
        contacts: turned,
        force: frame.enter(force),
        twist,
        height: line.y,
        near: askNear,
      };
      const flat: ILoadRegion | undefined = measureFlatSupport(question);
      if (flat !== undefined) {
        cachedAsk = {
          fx: force.x,
          fy: force.y,
          fz: force.z,
          twist,
          height: line.y,
          frame,
          region: flat,
        };
        if (!flat.bears) return { success: true, value: -Infinity };
        return {
          success: true,
          value: measureRegionReserve(flat, line, askNear).reserve,
        };
      }
      // When only non-negativity vs exact negative violation is needed, test single-point
      // feasibility in 1 LP before outlining the entire 2D support polygon.
      if (!exact && limited && testFeasible !== undefined && testFeasible(question, line))
        return { success: true, value: 0 };
      const computed: ILoadRegion | undefined = limited
        ? measureBoundedSupport(question, tolerance)
        : measureSupportRegion(question, tolerance);
      if (computed !== undefined) {
        cachedAsk = {
          fx: force.x,
          fy: force.y,
          fz: force.z,
          twist,
          height: line.y,
          frame,
          region: computed,
        };
        if (!computed.bears) return { success: true, value: -Infinity };
        return {
          success: true,
          value: measureRegionReserve(computed, line, askNear).reserve,
        };
      }
    }
    const zero: Vector = { x: 0, y: 0, z: 0 };
    const answer: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = AutoMovieKinematicsMassSupport.measure(
      {
        mass: 1,
        gravity,
        centre: about,
        acceleration: V.add(force, gravity),
        turning: moment,
        force: zero,
        moment: zero,
        contacts,
        tolerance,
        loads: false,
      },
    );
    return answer.success
      ? { success: true, value: answer.value.reserve }
      : answer;
  }

  function read(
    load: IMassLoad,
    about: Vector,
    exact: boolean = true,
  ): IAutoMovieStagingResult<number> {
    if (!region) {
      if (!exact && plainSubset !== null) {
        const push: Vector = level.enter(load.force);
        const lean: number = Math.sqrt(push.x * push.x + push.z * push.z);
        if (push.y > 0 && lean <= plainSubset.minRough * push.y) {
          const turn: Vector = level.enter(load.moment);
          const { x, y, z }: Vector = level.enter(about);
          const awayX: number = ((y - plainSubset.height) * push.x - turn.z) / push.y;
          const awayZ: number = ((y - plainSubset.height) * push.z + turn.x) / push.y;
          const twist: number = Math.abs(turn.y + awayZ * push.x - awayX * push.z);
          if (twist <= plainSubset.maxTwistFactor * push.y) {
            const place: ILevelPoint = { x: x - awayX, z: z - awayZ };
            const reserve: IRegionReserve = measureRegionReserve(
              plainSubset.region,
              place,
              plainSubset.near,
            );
            if (reserve.reserve >= 0) {
              if (twist <= plainSubset.near * push.y)
                return { success: true, value: reserve.reserve };
              if (reserve.reserve > 0 && plainSubset.wide > 0) {
                const arms: readonly ILevelPoint[] = plainSubset.region.corners.map(
                  ({ x: cx, z: cz }) => ({ x: cx - place.x, z: cz - place.z }),
                );
                const held: number =
                  ((plainSubset.minRough * push.y - lean) / plainSubset.wide) *
                  spreadWeight(arms);
                if (twist < held)
                  return {
                    success: true,
                    value: reserve.reserve * (1 - twist / held),
                  };
              }
            }
          }
        }
      }
      return ask(load, about, exact);
    }
    const push: Vector = level.enter(load.force);
    const lean: number = Math.sqrt(push.x * push.x + push.z * push.z);
    if (push.y <= 0 || lean > maxRough * push.y)
      return { success: true, value: -Infinity };
    if (lean > minRough * push.y) return ask(load, about, exact);

    // The place on the plane about which the load has no moment but that about the upright.
    const turn: Vector = level.enter(load.moment);
    const { x, y, z }: Vector = level.enter(about);
    const awayX: number = ((y - height) * push.x - turn.z) / push.y;
    const awayZ: number = ((y - height) * push.z + turn.x) / push.y;
    const twist: number = Math.abs(turn.y + awayZ * push.x - awayX * push.z);
    const place: ILevelPoint = { x: x - awayX, z: z - awayZ };
    if (twist > maxTwistFactor * push.y)
      return { success: true, value: -Infinity };
    const reserve: IRegionReserve = measureRegionReserve(region, place, near);
    if (twist <= near * push.y)
      return { success: true, value: reserve.reserve };
    if (reserve.reserve > 0) {
      const held: number = turnMost(region, place, push.y, lean);
      return twist < held
        ? { success: true, value: reserve.reserve * (1 - twist / held) }
        : ask(load, about, exact);
    }
    // From the nearest border inward to the middle the greatest turn rises at least evenly,
    // so the nearest place that also holds this turn lies no farther in than its part.
    const middle: ILevelPoint = {
      x: region.corners.reduce((sum, corner) => sum + corner.x, 0) / region.corners.length,
      z: region.corners.reduce((sum, corner) => sum + corner.z, 0) / region.corners.length,
    };
    const most: number = turnMost(region, middle, push.y, lean);
    const inward: number = AutoMovieGeometryMath.hypot(
      place.x + reserve.reserve * reserve.x - middle.x,
      place.z + reserve.reserve * reserve.z - middle.z,
    );
    return twist < most
      ? { success: true, value: reserve.reserve - (twist / most) * inward }
      : ask(load, about, exact);
  }

  /** A turn about the upright through a place that friction can always hold, newton metres. */
  function turnMost(
    { corners }: ILoadRegion,
    place: ILevelPoint,
    push: number,
    lean: number,
  ): number {
    const arms: readonly ILevelPoint[] = corners.map(({ x, z }) => ({
      x: x - place.x,
      z: z - place.z,
    }));
    return ((Math.min(...rough) * push - lean) / wide) * spreadWeight(arms);
  }
  return { read };
}

/**
 * The greatest mean squared distance that parts of a weight on corners can have from the
 * place that they have in the mean, which is the origin here.
 *
 * Three corners around the place are enough, so all such triangles are compared.
 */
function spreadWeight(arms: readonly ILevelPoint[]): number {
  let most: number = 0;
  for (const [i, a] of arms.entries())
    for (const [j, b] of arms.slice(i + 1).entries())
      for (const c of arms.slice(i + j + 2)) {
        const whole: number = (b.x -
          a.x) * (c.z -
          a.z) -
          (b.z -
          a.z) * (c.x -
          a.x);
        if (whole === 0) continue;
        const parts: readonly number[] = [b.x * c.z - b.z * c.x, c.x * a.z - c.z * a.x, a.x * b.z - a.z * b.x].map(
          (part) => part / whole,
        );
        if (parts.some((part) => part < 0)) continue;
        most =
          Math.max(most, [a, b, c].reduce((sum, { x, z }, index) => sum + parts[index]! * (x * x + z * z), 0));
      }
  return most;
}
