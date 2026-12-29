import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingRidingSupport,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { IPasses } from "../leg-solving/IPasses";
import { rebaseRidingOffset } from "../staging-playing/rebaseRidingOffset";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Resolve Compiler-bound default riding supports after choices and clocks have settled (#8811).
 *
 * Each riding support is clipped to `[max(rider.from, carrier.from, support.from), earliestTakeover)`
 * using only active statements (already excluding unchosen choice branches). Unrelated joint/limb
 * goals and future seats do not suppress the initial ride, and release/takeover never auto-returns.
 * Incompatible initial poses or velocities without a declared transition/impact emit a diagnostic
 * instead of silently snapping.
 */
export function applyRidingSupports(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  ridingSupports: readonly IAutoMovieStagingRidingSupport[],
  passes: Pick<IPasses, "tell">,
): IAutoMovieResolvedStaging {
  if (ridingSupports.length === 0) return staging;
  const bodyById = new Map<string, number>();
  for (let i = 0; i < staging.bodies.length; ++i)
    bodyById.set(staging.bodies[i]!.id, i);

  const ordered = orderRidingSupports(ridingSupports);
  const { tolerance } = staging.staging;
  const angTolRad: number = AutoMovieGeometryMath.radians(tolerance.angle);
  const dtTol: number = Math.max(tolerance.time, 1e-3);

  const worldStartCache = new Map<number, IAutoMovieRigidTransform | null>();
  const worldVelCache = new Map<number, IAutoMovieStagingVelocity | null>();
  const synthetic: IAutoMovieResolvedStatement[] = [];
  const nextBodies: IAutoMovieResolvedBody[] = staging.bodies.slice();
  let bodiesChanged: boolean = false;

  const restLinkInRoot = (
    rig: IAutoMovieResolvedRig,
    link: number,
  ): IAutoMovieRigidTransform => {
    const chain: number[] = [];
    for (let at = link; at > 0; at = rig.links[at]!.parent) chain.push(at);
    let current: IAutoMovieRigidTransform = IDENTITY;
    for (let i = chain.length - 1; i >= 0; --i) {
      const linkInfo = rig.links[chain[i]!]!;
      const joint = rig.rig.joints?.[linkInfo.joint];
      if (joint)
        current = AutoMovieGeometryRigidTransform.prepareCompose(current)(
          joint.frame,
        );
    }
    return current;
  };

  const resolveBodyStart = (
    bodyIndex: number,
    visiting: Set<number>,
  ): {
    readonly at: IAutoMovieRigidTransform | null;
    readonly velocity: IAutoMovieStagingVelocity | null;
  } => {
    if (worldStartCache.has(bodyIndex))
      return {
        at: worldStartCache.get(bodyIndex) ?? null,
        velocity: worldVelCache.get(bodyIndex) ?? null,
      };
    if (visiting.has(bodyIndex)) return { at: null, velocity: null };
    const body = nextBodies[bodyIndex]!;
    if (body.start === null) {
      worldStartCache.set(bodyIndex, null);
      worldVelCache.set(bodyIndex, null);
      return { at: null, velocity: null };
    }
    visiting.add(bodyIndex);
    let baseAt: IAutoMovieRigidTransform | null = null;
    let baseVel: IAutoMovieStagingVelocity | null = null;
    const frame = body.start.in;
    if (frame.type === "fixed") {
      if (frame.body < 0) {
        baseAt = frame.transform;
      } else {
        const parent = resolveBodyStart(frame.body, visiting);
        if (parent.at !== null) {
          const parentLink = restLinkInRoot(
            nextBodies[frame.body]!.rig,
            frame.link,
          );
          const linkWorld = AutoMovieGeometryRigidTransform.prepareCompose(
            parent.at,
          )(parentLink);
          baseAt = AutoMovieGeometryRigidTransform.prepareCompose(linkWorld)(
            frame.transform,
          );
          baseVel = parent.velocity;
        }
      }
    }
    visiting.delete(bodyIndex);
    const at =
      baseAt === null
        ? null
        : AutoMovieGeometryRigidTransform.prepareCompose(baseAt)(
            body.start.place,
          );
    const velocity = body.start.velocity ?? baseVel;
    worldStartCache.set(bodyIndex, at);
    worldVelCache.set(bodyIndex, velocity);
    return { at, velocity };
  };

  for (const support of ordered) {
    const riderIndex = bodyById.get(support.rider);
    const carrierIndex = bodyById.get(support.carrier);
    if (
      riderIndex === undefined ||
      carrierIndex === undefined ||
      riderIndex === carrierIndex
    )
      continue;
    const riderBody = nextBodies[riderIndex]!;
    const carrierBody = nextBodies[carrierIndex]!;
    if (riderBody.fixed) continue;

    const tRiderFrom: number = seconds[riderBody.from]!;
    const tRiderTo: number = seconds[riderBody.to]!;
    const tCarrierFrom: number = seconds[carrierBody.from]!;
    const tCarrierTo: number = seconds[carrierBody.to]!;
    if (!(tRiderFrom < tRiderTo && tCarrierFrom < tCarrierTo)) continue;

    let startMoment: number =
      tCarrierFrom > tRiderFrom ? carrierBody.from : riderBody.from;
    let rideStart: number = Math.max(tRiderFrom, tCarrierFrom);
    if (support.from !== undefined) {
      const fromMoment = findInstantMoment(staging, support.from);
      if (fromMoment === null) continue;
      const tFrom: number = seconds[fromMoment]!;
      if (!(tFrom < Infinity)) continue;
      if (tFrom > rideStart) {
        rideStart = tFrom;
        startMoment = fromMoment;
      }
    }

    const endMoment: number =
      tCarrierTo < tRiderTo ? carrierBody.to : riderBody.to;
    const maxEnd: number = Math.min(tRiderTo, tCarrierTo);
    if (!(rideStart < maxEnd)) continue;

    let takeoverMoment: number = endMoment;
    let takeoverSecond: number = maxEnd;
    for (let s = 0; s < staging.statements.length; ++s) {
      const stmt = staging.statements[s]!;
      if (stmt.from < 0) continue;
      const tFrom: number = seconds[stmt.from]!;
      if (tFrom >= takeoverSecond) continue;
      const tTo: number = stmt.to >= 0 ? seconds[stmt.to]! : tFrom;
      if (stmt.to >= 0 && tTo <= rideStart) continue;
      if (!isRootSupportTakeover(stmt, riderIndex, support.rider))
        continue;
      if (tFrom <= rideStart) {
        takeoverSecond = rideStart;
        takeoverMoment = startMoment;
        break;
      }
      takeoverSecond = tFrom;
      takeoverMoment = stmt.from;
    }
    if (!(rideStart < takeoverSecond)) continue;

    const resolvedLink = resolveCarrierLink(carrierBody.rig, support.carrierLink);
    if (resolvedLink === null) {
      passes.tell(
        stagingFinding({
          kind: "reference",
          segments: ["bodies", riderIndex],
          value: support.carrierLink ?? null,
          expected: `A link or site on carrier "${support.carrier}"`,
          reason: `Default riding support "${support.id}" names unknown link or site "${support.carrierLink}" on "${support.carrier}".`,
          fix: "Bind the riding support to an existing link or port site on the carrier.",
        }),
      );
      continue;
    }

    let localOffset: IAutoMovieRigidTransform = support.localOffset;
    // Check weld compatibility when the rider begins with an explicit world start pose/rate.
    if (
      riderBody.start !== null &&
      Math.abs(rideStart - tRiderFrom) <= tolerance.time
    ) {
      const carrierStart = resolveBodyStart(carrierIndex, new Set());
      const riderStart = resolveBodyStart(riderIndex, new Set());
      if (carrierStart.at !== null && riderStart.at !== null) {
        const carrierLinkLocal = AutoMovieGeometryRigidTransform.prepareCompose(
          restLinkInRoot(carrierBody.rig, resolvedLink.link),
        )(resolvedLink.prefix);
        const carrierFrameWorld = AutoMovieGeometryRigidTransform.prepareCompose(
          carrierStart.at,
        )(carrierLinkLocal);
        const rebased = rebaseRidingOffset(
          { at: carrierFrameWorld, velocity: carrierStart.velocity },
          { at: riderStart.at, velocity: riderBody.start.velocity },
        );
        const posErr: number = AutoMovieGeometryVector3.distance(
          rebased.localOffset.position,
          support.localOffset.position,
        );
        const angErr: number = AutoMovieGeometryQuaternion.angle(
          rebased.localOffset.rotation,
          support.localOffset.rotation,
        );
        const hasImpact: boolean = hasImpulseAt(
          staging,
          seconds,
          riderIndex,
          rideStart,
          tolerance.time,
        );
        const hasVelocityMismatch: boolean =
          riderBody.start.velocity !== null &&
          !hasImpact &&
          (AutoMovieGeometryVector3.length(rebased.localLinear) >
            tolerance.distance / dtTol ||
            AutoMovieGeometryVector3.length(rebased.localAngularRad) >
              angTolRad / dtTol);
        if (posErr > tolerance.distance || angErr > angTolRad || hasVelocityMismatch) {
          passes.tell(
            stagingFinding({
              kind: "conflict",
              segments: ["bodies", riderIndex],
              value: support.id,
              expected: `Initial pose and velocity compatible with carrier "${support.carrier}"`,
              reason: `Rider "${support.rider}" starts outside its riding weld on "${support.carrier}" (${posErr.toFixed(4)} m, ${AutoMovieGeometryMath.degrees(angErr).toFixed(2)} deg) without a declared transition or impact.`,
              fix: "Start the rider at its carrier-relative pose and velocity, or declare an explicit transition or impact.",
            }),
          );
          continue;
        }
        localOffset = rebased.localOffset;
      }
    }

    const composedOffset: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(resolvedLink.prefix)(
        localOffset,
      );
    const carrierFrame: IAutoMovieResolvedFrameFixed = {
      type: "fixed",
      body: carrierIndex,
      link: resolvedLink.link,
      site: resolvedLink.site,
      transform: composedOffset,
    };
    const riderFrame: IAutoMovieResolvedFrameFixed = {
      type: "fixed",
      body: riderIndex,
      link: 0,
      site: -1,
      transform: IDENTITY,
    };
    const fromRef = {
      type: "instant" as const,
      id: `${support.id}#from`,
    };
    const toRef = {
      type: "instant" as const,
      id: `${support.id}#to`,
    };
    const carrierRef =
      support.carrierLink === undefined
        ? ({ type: "body", body: support.carrier } as const)
        : ({
            type: "body",
            body: support.carrier,
            frame: support.carrierLink,
          } as const);
    synthetic.push({
      address: { path: [support.id], passes: [] },
      statement: {
        type: "relation",
        id: support.id,
        during: { type: "interval", from: fromRef, to: toRef },
        a: { type: "offset", from: carrierRef, by: localOffset },
        b: { type: "body", body: support.rider },
        meet: "frames",
        lead: 1,
      },
      from: startMoment,
      to: takeoverMoment,
      cuts: new Int32Array(),
      frames: [carrierFrame, riderFrame],
      bodies: new Int32Array(),
      sets: [],
      statements: new Int32Array(),
      moments: new Int32Array(),
      coordinates: [],
      rank: null,
    });

    // If the rider had no authored start, seat its start in the carrier link frame so nested riders
    // and first-instant posing read the exact carrier-relative offset without a missing-start warning.
    if (
      riderBody.start === null &&
      Math.abs(rideStart - tRiderFrom) <= tolerance.time
    ) {
      const restValues = Float64Array.from(
        riderBody.rig.coordinates,
        ({ rest }) => rest,
      );
      nextBodies[riderIndex] = {
        ...riderBody,
        start: {
          in: carrierFrame,
          place: IDENTITY,
          values: restValues,
          rates: new Float64Array(restValues.length),
          velocity: null,
        },
      };
      bodiesChanged = true;
      worldStartCache.delete(riderIndex);
      worldVelCache.delete(riderIndex);
    }
  }

  if (synthetic.length === 0) return staging;
  return {
    ...staging,
    ...(bodiesChanged ? { bodies: nextBodies } : {}),
    statements: [...staging.statements, ...synthetic],
  };
}

/** Order riding supports carrier-before-rider while keeping valid siblings beside any cycle. */
function orderRidingSupports(
  supports: readonly IAutoMovieStagingRidingSupport[],
): readonly IAutoMovieStagingRidingSupport[] {
  const byRider = new Map<string, IAutoMovieStagingRidingSupport>();
  for (const one of supports)
    if (!byRider.has(one.rider)) byRider.set(one.rider, one);
  const ok = new Map<string, boolean>();
  const visiting = new Set<string>();
  const ordered: IAutoMovieStagingRidingSupport[] = [];
  const visit = (rider: string): boolean => {
    const cached = ok.get(rider);
    if (cached !== undefined) return cached;
    if (visiting.has(rider)) return false;
    const own = byRider.get(rider);
    if (own === undefined) return true;
    visiting.add(rider);
    const parentOk = !byRider.has(own.carrier) || visit(own.carrier);
    visiting.delete(rider);
    ok.set(rider, parentOk);
    if (parentOk) ordered.push(own);
    return parentOk;
  };
  for (const rider of byRider.keys()) visit(rider);
  return ordered;
}

/** Whether an active statement actually takes over root support for `riderIndex`. */
function isRootSupportTakeover(
  resolved: IAutoMovieResolvedStatement,
  riderIndex: number,
  riderId: string,
): boolean {
  const { statement, frames } = resolved;
  switch (statement.type) {
    case "relation": {
      if (statement.meet !== "frames" && statement.meet !== "surfaces")
        return false;
      const aBodies = bodiesOfFrame(frames[0]!);
      const bBodies = bodiesOfFrame(frames[1]!);
      const hasRider =
        aBodies.includes(riderIndex) || bBodies.includes(riderIndex);
      if (!hasRider) return false;
      const hasExternal =
        aBodies.length === 0 ||
        bBodies.length === 0 ||
        aBodies.some((b) => b !== riderIndex) ||
        bBodies.some((b) => b !== riderIndex);
      return hasExternal;
    }
    case "release":
      return statement.body === riderId && statement.joints === undefined;
    case "path": {
      if (statement.course.type === "rate") return false;
      const moved = frames[0];
      return (
        moved !== undefined &&
        moved.type === "fixed" &&
        moved.body === riderIndex &&
        moved.link === 0
      );
    }
    case "base":
      return statement.body === riderId && statement.root !== undefined;
    case "goal": {
      if (statement.aim.type !== "frame") return false;
      const target = frames[0];
      if (
        target === undefined ||
        target.type !== "fixed" ||
        target.body !== riderIndex ||
        target.link !== 0
      )
        return false;
      if (statement.by !== undefined && statement.by.length > 0) return false;
      if (statement.roots !== undefined && !statement.roots.includes(riderId))
        return false;
      return true;
    }
    default:
      return false;
  }
}

function resolveCarrierLink(
  rig: IAutoMovieResolvedRig,
  carrierLink: string | undefined,
): {
  readonly link: number;
  readonly site: number;
  readonly prefix: IAutoMovieRigidTransform;
} | null {
  if (carrierLink === undefined)
    return { link: 0, site: -1, prefix: IDENTITY };
  const linkIdx = rig.links.findIndex(({ id }) => id === carrierLink);
  if (linkIdx >= 0) return { link: linkIdx, site: -1, prefix: IDENTITY };
  const siteIdx = rig.sites.findIndex(({ id }) => id === carrierLink);
  if (siteIdx >= 0) {
    const site = rig.sites[siteIdx]!;
    const rawSite = rig.rig.sites?.[siteIdx];
    const prefix: IAutoMovieRigidTransform =
      rawSite?.on.type === "link"
        ? rawSite.on.frame
        : (site.carried?.transform ?? IDENTITY);
    return { link: site.link, site: siteIdx, prefix };
  }
  return null;
}

function findInstantMoment(
  staging: IAutoMovieResolvedStaging,
  reference: IAutoMovieInstantReference,
): number | null {
  if (reference.type === "instant") {
    for (const stmt of staging.statements) {
      if (stmt.statement.type !== "instant") continue;
      if (
        stmt.statement.id === reference.id ||
        stmt.address.path.at(-1) === reference.id ||
        stmt.address.path.join("/") === reference.id
      )
        return stmt.from;
    }
    if (reference.id === "start") return 0;
    if (reference.id === "end") return 1;
    return null;
  }
  if (reference.type === "edge") {
    for (const stmt of staging.statements) {
      if (
        stmt.address.path.at(-1) === reference.statement ||
        stmt.address.path.join("/") === reference.statement
      )
        return reference.side === "begin" ? stmt.from : stmt.to;
    }
    return null;
  }
  return null;
}

function hasImpulseAt(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  bodyIndex: number,
  second: number,
  tolerance: number,
): boolean {
  for (const stmt of staging.statements) {
    if (
      stmt.statement.type !== "influence" ||
      stmt.statement.law.type !== "impulse"
    )
      continue;
    if (stmt.from < 0 || Math.abs(seconds[stmt.from]! - second) > tolerance)
      continue;
    if (stmt.frames.some((frame) => bodiesOfFrame(frame).includes(bodyIndex)))
      return true;
  }
  return false;
}
