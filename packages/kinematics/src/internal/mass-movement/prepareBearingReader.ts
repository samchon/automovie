import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBearingReader } from "./IBearingReader";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import type { IMassLoad } from "./IMassLoad";
import type { IMultiLevelGroup } from "./IMultiLevelGroup";
import type { IRegionReserve } from "./IRegionReserve";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { certifyMultiLevelSupport } from "./certifyMultiLevelSupport";
import { isLimitedContact } from "./isLimitedContact";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureMassSupport } from "./measureMassSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { preparePyramidSeparation } from "./preparePyramidSeparation";
import { prepareRoundSupport } from "./prepareRoundSupport";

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
  testFeasible?: BearingFeasibility,
): IBearingReader {
  const fall: number = V.length(gravity);
  const up: Vector = fall > 0 ? V.scale(gravity, -1 / fall) : { x: 0, y: 1, z: 0 };
  const level: ILevelFrame = prepareLevelFrame(up);
  const fixed: IBearingQuestion["contacts"] = turnContacts(level);
  const isPlainContact = ({
    normal,
    share,
    force,
    most,
    pull,
    friction,
    slides,
    passes,
  }: AutoMovieKinematicsMassSupport.IContact): boolean => {
    if (
      normal === null ||
      slides ||
      passes ||
      share !== null ||
      force !== null ||
      most !== null ||
      (pull ?? 0) !== 0 ||
      friction === null
    )
      return false;
    const n: Vector = normal;
    if (!(n.y >= 1 - ROUNDING)) return false;
    const transverse: number = AutoMovieGeometryMath.hypot(n.x, n.z);
    // Check transverse components directly: second-order `1 - n.y` hides first-order tilts
    // such as `1e-7` or `2^-48`. Require the contact's actual friction cone to contain the
    // level upright (`transverse <= friction * n.y`, which requires exact `0` when friction === 0)
    // and stay within `ROUNDING * n.y` of vertical.
    return transverse <= Math.min(ROUNDING, friction) * n.y;
  };
  const allowsZeroForce = ({
    share,
    force,
    passes,
  }: AutoMovieKinematicsMassSupport.IContact): boolean =>
    share === null &&
    force === null &&
    (!passes || (passes.least <= 0 && passes.most >= 0));
  const places: readonly (ILoadPlace & { readonly y: number })[] = fixed.flatMap(
    ({ corners }, index) =>
      corners.map((corner) => ({ ...corner, bearers: [index] })),
  );
  const near: number = ROUNDING * Math.max(...places.map(V.length));
  const height: number = places[0]!.y;
  const plain: boolean = fall > 0 && places.every(({ y }) => Math.abs(y - height) <= near) &&
    fixed.every(isPlainContact);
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

  // When not all contacts are plain on one level, build optional monotone coplanar plain-subset
  // certificates (one per distinct contact height, e.g. floor vs chair seat): if every non-plain
  // contact permits zero force, every plain contact also permits zero force, so feasibility of any
  // single level subset guarantees feasibility of the full contact set (reserve >= 0) with 0 LPs.
  const plainSubsets: {
    readonly region: ILoadRegion;
    readonly height: number;
    readonly near: number;
    readonly minRough: number;
    readonly maxTwistFactor: number;
    readonly wide: number;
  }[] = [];
  const plainMultiLevels: IMultiLevelGroup[] = [];
  if (!plain && fall > 0) {
    const levelGroups: {
      height: number;
      maxLen: number;
      readonly contacts: AutoMovieKinematicsMassSupport.IContact[];
      readonly levelContacts: IMultiLevelGroup.IContact[];
      readonly places: (ILoadPlace & { readonly y: number })[];
    }[] = [];
    let othersAllowZero: boolean = true;
    for (const contact of fixed) {
      if (!isPlainContact(contact)) {
        if (!allowsZeroForce(contact)) {
          othersAllowZero = false;
          break;
        }
        continue;
      }
      const pts: readonly Vector[] = contact.corners;
      if (pts.length === 0) continue;
      const cMaxLen: number = Math.max(...pts.map(V.length));
      const cNear: number = ROUNDING * cMaxLen;
      const cHeight: number = pts[0]!.y;
      if (!pts.every(({ y }) => Math.abs(y - cHeight) <= cNear)) continue;
      let group = levelGroups.find((g) => {
        const gNear: number = ROUNDING * Math.max(g.maxLen, cMaxLen);
        return pts.every(({ y }) => Math.abs(y - g.height) <= gNear);
      });
      if (group === undefined) {
        group = {
          height: cHeight,
          maxLen: cMaxLen,
          contacts: [],
          levelContacts: [],
          places: [],
        };
        levelGroups.push(group);
      } else if (cMaxLen > group.maxLen) {
        group.maxLen = cMaxLen;
      }
      const contactIdx: number = group.contacts.length;
      group.contacts.push(contact);
      group.levelContacts.push({
        corners: pts,
        normal: contact.normal!,
        friction: contact.friction!,
      });
      for (const pt of pts)
        group.places.push({ ...pt, bearers: [contactIdx] });
    }
    if (othersAllowZero) {
      for (const group of levelGroups) {
        const subNear: number = ROUNDING * group.maxLen;
        const subRegion: ILoadRegion = boundLoadPlaces(group.places, subNear);
        const subRough: readonly number[] = group.contacts.map(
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
        plainSubsets.push({
          region: subRegion,
          height: group.height,
          near: subNear,
          minRough: subMin,
          maxTwistFactor: (subMax * subWide) / Math.sqrt(3),
          wide: subWide,
        });
      }
      if (levelGroups.length >= 2) {
        for (const group of levelGroups)
          plainMultiLevels.push({
            height: group.height,
            contacts: group.levelContacts,
          });
      }
    }
  }

  const limited: boolean = contacts.some(isLimitedContact);
  let ownedSolver: IBoundedSupportSolver | null = isBoundedSupportSolver(
    testFeasible,
  )
    ? testFeasible
    : null;
  const getSolver = (): IBoundedSupportSolver => {
    if (ownedSolver === null) ownedSolver = prepareBoundedSupportSolver();
    return ownedSolver;
  };
  function turnContacts(frame: ILevelFrame): IBearingQuestion["contacts"] {
    return contacts.map((contact) => ({
      ...contact,
      corners: contact.corners.map(frame.enter),
      normal: contact.normal && frame.enter(contact.normal),
      ...(contact.slides ? { slides: { ...contact.slides, against: frame.enter(contact.slides.against) } } : {}),
      ...(contact.passes ? { passes: { ...contact.passes, along: frame.enter(contact.passes.along) } } : {}),
    }));
  }
  let fixedSeparation: ReturnType<typeof preparePyramidSeparation> | undefined;
  function separation(turned: IBearingQuestion["contacts"]): ReturnType<typeof preparePyramidSeparation> {
    if (turned !== fixed) return preparePyramidSeparation(turned);
    if (fixedSeparation === undefined) fixedSeparation = preparePyramidSeparation(fixed);
    return fixedSeparation;
  }
  let fixedRound: ReturnType<typeof prepareRoundSupport> | undefined;
  function round(question: IBearingQuestion): ILoadRegion {
    if (question.contacts !== fixed) return measureSupportRegion(question, tolerance, false);
    fixedRound ??= prepareRoundSupport(fixed, tolerance, false);
    return fixedRound(question);
  }
  let cachedAsk: {
    readonly fx: number;
    readonly fy: number;
    readonly fz: number;
    readonly twist: number;
    readonly height: number;
    readonly near: number;
    readonly exact: boolean;
    readonly fromFlat: boolean;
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
      const frame: ILevelFrame = V.dot(force, up) <= ROUNDING * length
        ? prepareLevelFrame(along)
        : level;
      const turned: IBearingQuestion["contacts"] = frame === level ? fixed : turnContacts(frame);
      const line: Vector = frame.enter(V.add(about, shift));
      const centre: Vector = frame.enter(about);
      const askNear: number = ROUNDING *
        Math.max(
          V.length(centre),
          ...turned.flatMap(({ corners }) =>
            corners.map((c) => V.length(c) + V.distance(c, centre)),
          ),
        );
      if (
        cachedAsk !== null &&
        (cachedAsk.fromFlat || cachedAsk.exact === exact) &&
        Object.is(cachedAsk.fx, force.x) &&
        Object.is(cachedAsk.fy, force.y) &&
        Object.is(cachedAsk.fz, force.z) &&
        Object.is(cachedAsk.twist, twist) &&
        Object.is(cachedAsk.height, line.y) &&
        Object.is(cachedAsk.near, askNear)
      ) {
        if (!cachedAsk.region.bears) return { success: true, value: -Infinity };
        return {
          success: true,
          value: measureRegionReserve(cachedAsk.region, line, askNear).reserve,
        };
      }
      // Compute the region directly and cache it for identical subsequent (force, twist, height, near) queries.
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
          near: askNear,
          exact,
          fromFlat: true,
          region: flat,
        };
        if (!flat.bears) return { success: true, value: -Infinity };
        return {
          success: true,
          value: measureRegionReserve(flat, line, askNear).reserve,
        };
      }
      // For limited contacts with `exact = false`, project the load line onto the bounded support
      // region in one sparse QP over free place variables `(x, z)` before outlining: certified
      // projection gives `0` inside, `-distance` outside, or `-Infinity` only on a certified empty
      // whole region; undecided, artificial OPEN limits, and ambiguous tolerance bands fall back
      // to `measureBoundedSupport`.
      if (!exact && limited) {
        const projected: IBoundedProjection = getSolver().project(
          question,
          line,
        );
        if (projected.type === "certified")
          return { success: true, value: projected.reserve };
        if (projected.type === "empty")
          return { success: true, value: -Infinity };
      }
      // For unrestricted contacts with `exact = false`, test single-point feasibility in 1 LP
      // using the inscribed 16-gon friction pyramid before outlining with round friction cones.
      if (
        !exact &&
        !limited &&
        testFeasible !== undefined &&
        testFeasible(question, line, (matrix, bounds): boolean =>
          separation(turned)?.(matrix, bounds) ?? false,
        )
      )
        return { success: true, value: 0 };
      const computed: ILoadRegion | undefined = limited
        ? measureBoundedSupport(
            question,
            tolerance,
            false,
            getSolver().search,
          )
        : round(question);
      if (computed !== undefined) {
        cachedAsk = {
          fx: force.x,
          fy: force.y,
          fz: force.z,
          twist,
          height: line.y,
          near: askNear,
          exact,
          fromFlat: false,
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
    const answer: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = measureMassSupport(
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
      length > 0 ? getSolver().search : undefined,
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
      if (!exact && plainSubsets.length > 0) {
        const push: Vector = level.enter(load.force);
        const lean: number = Math.sqrt(push.x * push.x + push.z * push.z);
        if (push.y > 0) {
          const turn: Vector = level.enter(load.moment);
          const { x, y, z }: Vector = level.enter(about);
          for (const sub of plainSubsets) {
            if (lean > sub.minRough * push.y) continue;
            const awayX: number = ((y - sub.height) * push.x - turn.z) / push.y;
            const awayZ: number = ((y - sub.height) * push.z + turn.x) / push.y;
            const twist: number = Math.abs(turn.y + awayZ * push.x - awayX * push.z);
            if (twist > sub.maxTwistFactor * push.y) continue;
            const place: ILevelPoint = { x: x - awayX, z: z - awayZ };
            const reserve: IRegionReserve = measureRegionReserve(
              sub.region,
              place,
              sub.near,
            );
            if (reserve.reserve < 0) continue;
            if (twist <= sub.near * push.y)
              return { success: true, value: reserve.reserve };
            if (reserve.reserve > 0 && sub.wide > 0) {
              const arms: readonly ILevelPoint[] = sub.region.corners.map(
                ({ x: cx, z: cz }) => ({ x: cx - place.x, z: cz - place.z }),
              );
              const held: number =
                ((sub.minRough * push.y - lean) / sub.wide) *
                spreadWeight(arms);
              if (twist < held)
                return {
                  success: true,
                  value: reserve.reserve * (1 - twist / held),
                };
            }
          }
          if (
            plainMultiLevels.length >= 2 &&
            certifyMultiLevelSupport(plainMultiLevels, push, turn, { x, y, z })
          )
            return { success: true, value: 0 };
        }
      }
      return ask(load, about, exact);
    }
    const push: Vector = level.enter(load.force);
    const lean: number = Math.sqrt(push.x * push.x + push.z * push.z);
    if (push.y === 0 && push.x === 0 && push.z === 0) return ask(load, about, exact);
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

type BearingFeasibility = ((...args: Parameters<IBoundedSupportSolver>) => boolean) & {
  readonly project?: IBoundedSupportSolver["project"];
  readonly search?: IBoundedSupportSolver["search"];
};

function isBoundedSupportSolver(
  candidate: BearingFeasibility | undefined,
): candidate is IBoundedSupportSolver {
  return (
    candidate !== undefined &&
    candidate.project !== undefined &&
    candidate.search !== undefined
  );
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
