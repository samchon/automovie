import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance } from "@automovie/physics";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IWrenchSpread } from "../motion-measuring/IWrenchSpread";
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
import { MASS_READING } from "./MASS_READING";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { certifyMultiLevelSupport } from "./certifyMultiLevelSupport";
import { clearTwist } from "./clearTwist";
import { isLimitedContact } from "./isLimitedContact";
import { listRayContacts } from "./listRayContacts";
import { listRoundContacts } from "./listRoundContacts";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureMassSupport } from "./measureMassSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { measureSupportRegion } from "./measureSupportRegion";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { preparePlainReserve } from "./preparePlainReserve";
import { preparePyramidSeparation } from "./preparePyramidSeparation";
import { prepareRoundSupport } from "./prepareRoundSupport";
import { prepareWeightSpread } from "./prepareWeightSpread";
import { refuseMass } from "./refuseMass";
import { supportRounding } from "./supportRounding";
import { widestPair } from "./widestPair";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;
const AXES: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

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
  gravity: IAutoMovieVector3,
  tolerance: number,
  feasibility?: BearingFeasibility | { readonly get: () => IBoundedSupportSolver },
): IBearingReader {
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const up: IAutoMovieVector3 = fall > 0
    ? AutoMovieGeometryVector3.scale(gravity, -1 / fall)
    : { x: 0, y: 1, z: 0 };
  const level: ILevelFrame = prepareLevelFrame(up);
  const origin = contacts[0]!.corners[0]!;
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
    const n: IAutoMovieVector3 = normal;
    if (n.y < 1 - ROUNDING) return false;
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
  const reaches: readonly number[] = places.map(AutoMovieGeometryVector3.length);
  const near: number = ROUNDING * Math.max(...reaches);
  const height: number = places[0]!.y;
  const plain: boolean = fall > 0 && places.every(({ y }) => Math.abs(y - height) <= near) &&
    fixed.every(isPlainContact);
  const region: ILoadRegion | null = plain
    ? boundLoadPlaces(places, near)
    : null;
  let plainReserve: ReturnType<typeof preparePlainReserve> | undefined;
  const rough: readonly number[] = contacts.map(
    ({ friction }) => friction ?? 0,
  );
  const minRough: number = rough.length > 0 ? Math.min(...rough) : 0;
  const maxRough: number = rough.length > 0 ? Math.max(...rough) : 0;
  // All corners lie in a circle of this length over the root of 3 (Jung, 1901), so no friction turns by more.
  const wide = widestPair(region?.corners ?? [], AutoMovieGeometryVector3.horizontalDistance);
  const maxTwistFactor: number = (maxRough * wide) / Math.sqrt(3);

  // When not all contacts are plain on one level, build optional monotone coplanar plain-subset
  // certificates (one per distinct contact height, e.g. floor vs chair seat): if every non-plain
  // contact permits zero force, every plain contact also permits zero force, so feasibility of any
  // single level subset guarantees feasibility of the full contact set (reserve >= 0) with 0 LPs.
  const plainSubsets: (ILevelPlane & { readonly maxTwistFactor: number })[] = [];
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
      const pts: readonly IAutoMovieVector3[] = contact.corners;
      if (pts.length === 0) continue;
      const cMaxLen: number = Math.max(...pts.map(AutoMovieGeometryVector3.length));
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
      for (const pt of pts) group.places.push({ ...pt, bearers: [contactIdx] });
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
        const subWide = widestPair(subRegion.corners, AutoMovieGeometryVector3.horizontalDistance);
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

  const bearing: IBearingQuestion["contacts"] = listRayContacts(fixed);
  const limited: boolean = bearing.some(isLimitedContact);
  const testFeasible = typeof feasibility === "function" ? feasibility : undefined;
  let ownedSolver: IBoundedSupportSolver | null = isBoundedSupportSolver(
    testFeasible,
  )
    ? testFeasible
    : null;
  const getSolver = (): IBoundedSupportSolver => {
    if (ownedSolver === null)
      ownedSolver = typeof feasibility === "object" ? feasibility.get() : prepareBoundedSupportSolver();
    return ownedSolver;
  };
  function turnContacts(frame: ILevelFrame): IBearingQuestion["contacts"] {
    return contacts.map((contact) => ({
      ...contact,
      corners: contact.corners.map((corner) =>
        frame.enter(AutoMovieGeometryVector3.subtract(corner, origin)),
      ),
      habit: contact.habit && contact.habit.map((corner) => frame.enter(AutoMovieGeometryVector3.subtract(corner, origin))),
      normal: contact.normal && frame.enter(contact.normal),
      ...(contact.slides ? { slides: { ...contact.slides, against: frame.enter(contact.slides.against) } } : {}),
      ...(contact.passes ? { passes: { ...contact.passes, along: frame.enter(contact.passes.along) } } : {}),
    }));
  }
  let fixedSeparation: ReturnType<typeof preparePyramidSeparation> | undefined;
  function separation(
    turned: IBearingQuestion["contacts"],
  ): ReturnType<typeof preparePyramidSeparation> {
    if (turned !== bearing) return preparePyramidSeparation(turned);
    if (fixedSeparation === undefined)
      fixedSeparation = preparePyramidSeparation(bearing);
    return fixedSeparation;
  }
  let fixedRound: ReturnType<typeof prepareRoundSupport> | undefined;
  function round(question: IBearingQuestion): ILoadRegion {
    if (question.contacts !== bearing)
      return measureSupportRegion(question, tolerance, false);
    fixedRound ??= prepareRoundSupport(bearing, tolerance, false);
    return fixedRound(question);
  }
  let lastAway: {
    readonly force: IAutoMovieVector3;
    readonly twist: number;
    readonly line: IAutoMovieVector3;
    readonly away: ReturnType<typeof nearestOf>;
  } | null = null;
  let fixedDistance: ReturnType<typeof AutoMoviePhysicsBalance.prepareSupportDistance> | undefined;
  /** How far the line of a load runs outside of what the contacts bear, metres. */
  function nearestOf(
    { contacts: turned, force, twist }: IBearingQuestion,
    line: IAutoMovieVector3,
  ): ReturnType<ReturnType<typeof AutoMoviePhysicsBalance.prepareSupportDistance>> {
    if (turned !== bearing)
      return AutoMoviePhysicsBalance.prepareSupportDistance({ contacts: listRoundContacts(turned), tolerance })(force, twist, line);
    fixedDistance ??=
      AutoMoviePhysicsBalance.prepareSupportDistance({ contacts: listRoundContacts(bearing), tolerance });
    return fixedDistance(force, twist, line);
  }
  /** The greatest turns of the regions, prepared where a load first turns. */
  const spreads: Map<ILoadRegion, ReturnType<typeof prepareWeightSpread>> = new Map();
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
    { force, moment, rounding }: IMassLoad,
    about: IAutoMovieVector3,
    exact: boolean,
  ): ReturnType<IBearingReader["read"]> {
    const length: number = AutoMovieGeometryVector3.length(force);
    if (length > 0) {
      // A load and its moment can scale together beyond the range of their product.
      if (length === Infinity) return outsideRange();
      const along: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(force);
      // Retain the ordinary wrench arithmetic when both the reciprocal
      // square and the sum of three products fit. Scale before crossing otherwise.
      const square = length * length;
      const direct = square >= Number.MIN_VALUE / Number.EPSILON && square < Infinity &&
        Math.max(Math.abs(moment.x), Math.abs(moment.y), Math.abs(moment.z)) <= Number.MAX_VALUE / 3 / length;
      const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(direct ? force : along, moment);
      const shift: IAutoMovieVector3 = direct
        ? AutoMovieGeometryVector3.scale(arm, 1 / square)
        : { x: arm.x / length, y: arm.y / length, z: arm.z / length };
      const distance: number = AutoMovieGeometryVector3.length(shift);
      const spin: number = direct ? AutoMovieGeometryVector3.dot(force, moment) / length : AutoMovieGeometryVector3.dot(along, moment);
      // Neither an overflowing lever arm nor a moment outside binary64 proves a physical limit.
      if (distance === Infinity || AutoMovieGeometryMath.overflowsBinary64(spin)) return outsideRange();
      const twist: number = clearTwist(spin, rounding, distance);
      const frame: ILevelFrame = AutoMovieGeometryVector3.dot(force, up) <= ROUNDING * length
        ? prepareLevelFrame(along)
        : level;
      const turned: IBearingQuestion["contacts"] = frame === level
        ? fixed
        : turnContacts(frame);
      const centre: IAutoMovieVector3 = frame.enter(AutoMovieGeometryVector3.subtract(about, origin));
      const line: IAutoMovieVector3 = AutoMovieGeometryVector3.add(centre, frame.enter(shift));
      // Even representable offsets can add to a line outside the local coordinate range.
      if (AutoMovieGeometryMath.overflowsBinary64(line.x) || AutoMovieGeometryMath.overflowsBinary64(line.y) ||
          AutoMovieGeometryMath.overflowsBinary64(line.z)) return outsideRange();
      const askNear: number = supportRounding(centre, turned, turned === fixed ? reaches : undefined);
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
        return inRegion(cachedAsk.region, line, askNear);
      }
      // Compute the region directly and cache it for identical subsequent (force, twist, height, near) queries.
      const whole: IBearingQuestion = {
        contacts: turned,
        force: frame.enter(force),
        twist,
        height: line.y,
        near: askNear,
        tolerance,
      };
      const flat: ILoadRegion | undefined = measureFlatSupport(
        whole,
        turned === fixed ? (region ?? undefined) : undefined,
      );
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
        return inRegion(flat, line, askNear);
      }
      const bearers: IBearingQuestion["contacts"] = turned === fixed
        ? bearing
        : listRayContacts(turned);
      const question: IBearingQuestion = { ...whole, contacts: bearers };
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
          return measured(projected.reserve);
        if (projected.type === "empty")
          return { success: true, value: -Infinity, origin: "empty" };
      }
      // For unrestricted contacts with `exact = false`, test single-point feasibility in 1 LP
      // using the inscribed 16-gon friction pyramid before outlining with round friction cones.
      // Contacts that slide leave no room for rounding within their cones, so the last forces prove nothing there.
      if (
        !exact &&
        !limited &&
        bearers === turned &&
        feasibility !== undefined &&
        (testFeasible ?? getSolver())(question, line, (matrix, bounds): boolean =>
          separation(turned)?.(matrix, bounds) ?? false,
        )
      )
        return { success: true, value: 0 };
      // A sign or a miss needs the nearest place alone. Only a region without an end has to be outlined for it.
      if (!exact && !limited) {
        // Both sides of a second often ask the same.
        if (
          lastAway === null || !Object.is(lastAway.twist, twist) ||
          !isSameVector(lastAway.force, force) || !isSameVector(lastAway.line, line)
        )
          lastAway = { force, twist, line, away: nearestOf(question, line) };
        const { away } = lastAway;
        if (!away.success) return { success: true, value: -Infinity, origin: "empty" };
        if (away.distance !== null)
          return measured(away.distance <= askNear ? 0 : -away.distance);
      }
      let unresolved: string | undefined;
      const computed: ILoadRegion | undefined = limited
        ? measureBoundedSupport(question, tolerance, false, getSolver().search, (reason) => { unresolved = reason; })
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
        return inRegion(computed, line, askNear);
      }
      return refuseMass(MASS_READING, "undecided", null, "The limits of the support region",
        unresolved ?? "The bounded contact search could not establish the region for this load.",
        "Check the stated contact limits and the requested distance tolerance.");
    }
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const answer: IAutoMovieStagingResult<AutoMovieKinematicsMassSupport.ISupport> = measureMassSupport(
      {
        mass: 1,
        gravity,
        centre: about,
        acceleration: AutoMovieGeometryVector3.add(force, gravity),
        turning: moment,
        force: zero,
        moment: zero,
        contacts,
        tolerance,
        loads: false,
      },
    );
    return answer.success
      ? { success: true, value: answer.value.reserve, origin: "equilibrium" }
      : answer;
  }

  function read(
    load: IMassLoad,
    about: IAutoMovieVector3,
    exact: boolean = true,
  ): ReturnType<IBearingReader["read"]> {
    if (!region) {
      if (!exact && plainSubsets.length > 0) {
        const push: IAutoMovieVector3 = level.enter(load.force);
        const lean: number = AutoMovieGeometryMath.hypot(push.x, push.z);
        if (push.y > 0) {
          const turn: IAutoMovieVector3 = level.enter(load.moment);
          const { x, y, z }: IAutoMovieVector3 = level.enter(AutoMovieGeometryVector3.subtract(about, origin));
          for (const sub of plainSubsets) {
            if (lean > sub.minRough * push.y) continue;
            const awayX: number = ((y - sub.height) * push.x - turn.z) / push.y;
            const awayZ: number = ((y - sub.height) * push.z + turn.x) / push.y;
            // An overflowing projection cannot certify support on this subset.
            if (AutoMovieGeometryMath.overflowsBinary64(awayX) || AutoMovieGeometryMath.overflowsBinary64(awayZ))
              continue;
            const twist: number = twistAbout(load, push, turn, { x: awayX, y: y - sub.height, z: awayZ });
            if (twist === Infinity || twist > sub.maxTwistFactor * push.y) continue;
            const place: ILevelPoint = { x: x - awayX, z: z - awayZ };
            const reserve: IRegionReserve = measureRegionReserve(
              sub.region,
              place,
              sub.near,
            );
            if (reserve.reserve < 0) continue;
            if (twist === 0) return measured(reserve.reserve);
            if (reserve.reserve > 0 && sub.wide > 0) {
              const held: number =
                ((sub.minRough * push.y - lean) / sub.wide) *
                spreadOver(sub.region, place);
              if (twist < held)
                return measured(reserve.reserve * (1 - twist / held));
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
    const push: IAutoMovieVector3 = level.enter(load.force);
    const lean: number = AutoMovieGeometryMath.hypot(push.x, push.z);
    if (push.y === 0 && push.x === 0 && push.z === 0)
      return ask(load, about, exact);
    // A finite resultant may overflow when its horizontal components
    // are squared. Only the scaled norm can prove friction insufficient.
    if (push.y <= 0)
      return { success: true, value: -Infinity, origin: "normal" };
    if (lean > maxRough * push.y)
      return { success: true, value: -Infinity, origin: "friction" };
    if (lean > minRough * push.y) return ask(load, about, exact);

    // The place on the plane about which the load has no moment but that about the upright.
    const turn: IAutoMovieVector3 = level.enter(load.moment);
    const centre: IAutoMovieVector3 = level.enter(AutoMovieGeometryVector3.subtract(about, origin));
    const { x, y, z }: IAutoMovieVector3 = centre;
    const awayX: number = ((y - height) * push.x - turn.z) / push.y;
    const awayZ: number = ((y - height) * push.z + turn.x) / push.y;
    // A vanishing normal force can put the pressure point outside binary64.
    if (AutoMovieGeometryMath.overflowsBinary64(awayX) || AutoMovieGeometryMath.overflowsBinary64(awayZ))
      return outsideRange();
    const twist: number = twistAbout(load, push, turn, { x: awayX, y: y - height, z: awayZ });
    const place: ILevelPoint = { x: x - awayX, z: z - awayZ };
    // Overflow of the arm or its moment is not a physical twist limit.
    if (twist === Infinity || AutoMovieGeometryMath.overflowsBinary64(place.x) ||
        AutoMovieGeometryMath.overflowsBinary64(place.z)) return outsideRange();
    if (twist > maxTwistFactor * push.y)
      return { success: true, value: -Infinity, origin: "twist" };
    const rounding = (): number => supportRounding(centre, fixed, reaches);
    if (!exact && twist === 0 && region.corners.length >= 3)
      return measured((plainReserve ??= preparePlainReserve(region, near))(place, rounding));
    const reserve: IRegionReserve = measureRegionReserve(region, place, rounding);
    if (twist === 0) return measured(reserve.reserve);
    if (reserve.reserve > 0 && !exact) {
      const held: number = turnMost(region, place, push.y, lean);
      return twist < held
        ? measured(reserve.reserve * (1 - twist / held))
        : ask(load, about, exact);
    }
    // Every feasible pressure point lies in the hull. If its nearest point
    // can also bear the turn, no other point can shorten the miss.
    if (reserve.reserve <= 0 && wide > 0) {
      const nearest: ILevelPoint = {
        x: place.x + reserve.reserve * reserve.x,
        z: place.z + reserve.reserve * reserve.z,
      };
      if (twist < turnMost(region, nearest, push.y, lean))
        return measured(reserve.reserve);
    }
    return ask(load, about, exact);
  }

  function bears(
    load: IMassLoad,
    about: IAutoMovieVector3,
    spread: IWrenchSpread,
    margin: number,
  ): boolean {
    if (spread.force === 0 && spread.moment === 0) {
      const kept: ReturnType<IBearingReader["read"]> = read(load, about, margin > 0);
      return kept.success && kept.value >= margin;
    }
    if (spread.force === Infinity || spread.moment === Infinity) return false;
    if (region) return bearsLevel({ region, height, near, minRough, wide }, load, about, spread, margin);
    if (plainSubsets.some((plane) => bearsLevel(plane, load, about, spread, margin))) return true;
    // A fixed resultant fixes both the direction and the right side of
    // every share equation. Their intersection stays convex in moment.
    if (spread.force !== 0 && contacts.some(({ share }) => share !== null)) return false;
    const holds = (force: IAutoMovieVector3, moment: IAutoMovieVector3): boolean => {
      const kept: ReturnType<IBearingReader["read"]> = read({ force, moment }, about, false);
      return kept.success && kept.value >= 0;
    };
    if (!holds(load.force, load.moment)) return false;
    // The octahedron around a ball reaches the root of 3 times as far, and half of each part of a load
    // is left for the other one. To move the mass by the margin turns the load about its centre.
    const lever: number = Math.max(margin, 0) * (AutoMovieGeometryVector3.length(load.force) + spread.force);
    const wider: number = 2 * Math.sqrt(3) * (1 + ROUNDING);
    const push: number = wider * spread.force;
    const turn: number = wider * (spread.moment + lever);
    return AXES.every((axis) => [1, -1].every((sign) =>
      (push === 0 || holds(AutoMovieGeometryVector3.addScaled(load.force, axis, sign * push), load.moment)) &&
      (turn === 0 || holds(load.force, AutoMovieGeometryVector3.addScaled(load.moment, axis, sign * turn)))));
  }

  /** Whether a level plane alone bears all loads near one, wherever within a margin its mass is moved. */
  function bearsLevel(
    { region: held, height: ground, near: least, minRough: friction, wide: width }: ILevelPlane,
    load: IMassLoad,
    about: IAutoMovieVector3,
    { force: pushOff, moment: turnOff }: IWrenchSpread,
    margin: number,
  ): boolean {
    const push: IAutoMovieVector3 = level.enter(load.force);
    const turn: IAutoMovieVector3 = level.enter(load.moment);
    const { x, y, z }: IAutoMovieVector3 = level.enter(AutoMovieGeometryVector3.subtract(about, origin));
    const low: number = push.y - pushOff;
    if (low <= 0) return false;
    const lean: number = AutoMovieGeometryMath.hypot(push.x, push.z) + pushOff;
    if (lean > friction * low) return false;
    const lever: number = y - ground;
    const away: ILevelPoint = {
      x: (lever * push.x - turn.z) / push.y,
      z: (lever * push.z + turn.x) / push.y,
    };
    const arm: number = AutoMovieGeometryMath.hypot(away.x, away.z);
    // How far the place where the load presses can lie from that of the given one.
    const aside: number = ((Math.abs(lever) + arm) * pushOff + turnOff) / low;
    const twist: number = twistAbout(load, push, turn, { x: away.x, y: lever, z: away.z }) +
      turnOff + arm * pushOff + aside * lean;
    const reach: number = aside + Math.max(margin, 0) + least +
      ROUNDING * (1 + AutoMovieGeometryMath.hypot(x, y, z) + arm + aside);
    const isHeld = (at: ILevelPoint): boolean => {
      if (held.sides.some((side) => side.most - side.x * at.x - side.z * at.z < reach)) return false;
      if (twist === 0) return true;
      // The spread of a weight is concave, so the corners of a square around the places have the least.
      const spread: number = Math.min(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) =>
        spreadOver(held, { x: at.x + a! * reach, z: at.z + b! * reach })));
      return width > 0 && twist < ((friction * low - lean) / width) * spread;
    };
    const place: ILevelPoint = { x: x - away.x, z: z - away.z };
    if (isHeld(place)) return true;
    if (margin >= 0) return false;
    // What may be missing brings each of these places that far towards the middle of the corners.
    const [middleX, middleZ]: readonly number[] = (["x", "z"] as const).map((axis) =>
      held.corners.reduce((sum, corner) => sum + corner[axis], 0) / held.corners.length);
    const way: ILevelPoint = { x: middleX! - place.x, z: middleZ! - place.z };
    const far: number = AutoMovieGeometryMath.hypot(way.x, way.z);
    if (far === 0) return false;
    const share: number = Math.min(1, -margin / far);
    return isHeld({ x: place.x + share * way.x, z: place.z + share * way.z });
  }

  /** A turn about the upright through a place that friction can always hold, newton metres. */
  function turnMost(
    held: ILoadRegion,
    place: ILevelPoint,
    push: number,
    lean: number,
  ): number {
    return ((minRough * push - lean) / wide) * spreadOver(held, place);
  }

  function spreadOver(held: ILoadRegion, place: ILevelPoint): number {
    const spread: ReturnType<typeof prepareWeightSpread> = spreads.get(held) ??
      prepareWeightSpread(held.corners);
    spreads.set(held, spread);
    return spread(place);
  }
  return { read, bears };
}

/** Contacts on one level plane that bear a load by friction alone. */
interface ILevelPlane {
  readonly region: ILoadRegion;
  readonly height: number;
  readonly near: number;
  readonly minRough: number;
  readonly wide: number;
}

/** Replaying a prepared outline preserves its physical meaning, including a plane with no edges. */
function inRegion(region: ILoadRegion, line: ILevelPoint, near: number): ReturnType<IBearingReader["read"]> {
  if (!region.bears) return { success: true, value: -Infinity, origin: "empty" };
  if (!region.sides.length) return { success: true, value: Infinity, origin: "unbounded" };
  return measured(measureRegionReserve(region, line, near).reserve);
}

function measured(value: number): ReturnType<IBearingReader["read"]> {
  // A distance to a real edge can overflow but cannot prove an empty or unbounded region.
  return AutoMovieGeometryMath.overflowsBinary64(value) ? outsideRange() : { success: true, value };
}

function outsideRange(): ReturnType<IBearingReader["read"]> {
  return refuseMass(MASS_READING, "range", null, "A representable load line and distance",
    "The pressure calculation exceeds the range of the support coordinates.",
    "Check the force, moment and lever arm of the applied load.");
}

/**
 * The size of the twist about the upright through the place where a load presses on a level plane.
 *
 * A force through the centre contributes no twist. Subtracting the two rounded lever products can invent one even
 * when the moment is zero.
 *
 * @param push The force of the load in level axes.
 * @param turn Its moment in level axes.
 * @param away From the place where it presses to the centre.
 */
function twistAbout(
  { rounding }: IMassLoad,
  push: IAutoMovieVector3,
  turn: IAutoMovieVector3,
  away: IAutoMovieVector3,
): number {
  let spin = turn.y;
  if (turn.x !== 0 || turn.z !== 0) {
    const a = away.z * push.x;
    const b = away.x * push.z;
    // Cancel the common height term algebraically before subtracting overflowing products.
    if (AutoMovieGeometryMath.overflowsBinary64(a) || AutoMovieGeometryMath.overflowsBinary64(b) ||
        AutoMovieGeometryMath.overflowsBinary64(spin + a)) {
      const x = turn.x * (push.x / push.y);
      const z = turn.z * (push.z / push.y);
      if (AutoMovieGeometryMath.overflowsBinary64(x) || AutoMovieGeometryMath.overflowsBinary64(z)) return Infinity;
      spin = spin + x + z;
    } else spin = spin + a - b;
  }
  // An overflowing moment cannot be removed by a rounding allowance.
  if (AutoMovieGeometryMath.overflowsBinary64(spin)) return Infinity;
  return Math.abs(clearTwist(
    spin,
    rounding,
    AutoMovieGeometryVector3.length(away),
    AutoMovieGeometryVector3.length(push) / push.y,
  ));
}

/** Whether two vectors have the same bits. */
function isSameVector(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}

type BearingFeasibility = ((
  ...args: Parameters<IBoundedSupportSolver>
) => boolean) & {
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
