import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { chainCurves } from "../curve-writing/chainCurves";
import { cutCurve } from "../curve-writing/cutCurve";
import { fitMotion } from "../curve-writing/fitMotion";
import { WORLD } from "../frame-moving/WORLD";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { addCurves } from "../least-work/addCurves";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import type { IMassReader } from "../mass-leading/IMassReader";
import { inertiaOfMasses } from "../mass-leading/inertiaOfMasses";
import { massDuring } from "../mass-leading/massDuring";
import { prepareMassReaders } from "../mass-leading/prepareMassReaders";
import { readMass } from "../mass-leading/readMass";
import { findPieces } from "../pose-joining/findPieces";
import type { prepareIncoming } from "../strike-resolving/prepareIncoming";
import { clampUnloadedAttitude } from "./clampUnloadedAttitude";
import { prepareTurnBearing } from "./prepareTurnBearing";
import { turnRoot } from "./turnRoot";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Place the root of a body so that the common mass of its group goes the way that was found.
 *
 * The joints stay as they are, so the centre keeps its place as the root sees it. The root is
 * the way of the centre less that place, turned as the root is, and its velocity follows from
 * the same sum. Nothing is measured between two seconds.
 *
 * @param pieces The movement from which the mass was read.
 * @param masses The records of this group alone, in order of time.
 * @param isHeld Whether another group holds this one at a second.
 * @param massOf Readers of these pieces, shared with whoever read the masses before.
 * @param incoming Impacts already resolved for the movement of this mass.
 * @returns Its curves in the world over the time of the group that is finished now.
 */
export function rootUnderMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  group: IMassGroup,
  masses: readonly IAutoMovieResolvedMass[],
  isHeld: (second: number) => boolean,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
  incoming?: ReturnType<typeof prepareIncoming>,
): IAutoMovieStagingResult<IRootCurves> {
  const { passes, staging } = timed;
  const { body, phases, until } = group;
  const interval: IAutoMovieMotionInterval = {
    start: phases[0]!.interval.start,
    end: until,
  };
  const recordAt: ReturnType<typeof massDuring> = massDuring(masses, body);
  const turned: ReturnType<typeof turnRoot> = turnRoot(
    timed,
    pieces,
    group,
    isHeld,
    prepareTurnBearing(timed, body, recordAt, massOf),
    incoming,
    massOf,
  );
  if (!turned.success) return turned;

  // A body whose entire mass sits at the root link's origin has zero root-to-centre
  // arm in every pose; returning exact zeros avoids (m * x) / m - x ULP noise in fitCurve.
  const isRootOriginMass: boolean = (() => {
    const { rig } = staging.bodies[body]!;
    const rootId: string | undefined = rig.links[0]?.id;
    let hasRootMass: boolean = false;
    for (const link of rig.rig.links) {
      if ((link.contents?.length ?? 0) > 0) return false;
      const m = link.mass;
      if (link.id === rootId) {
        if (m === undefined || m === null) return false;
        if (m.centre.x !== 0 || m.centre.y !== 0 || m.centre.z !== 0) return false;
        hasRootMass = m.mass > 0;
      } else if (m !== undefined && m !== null && m.mass !== 0) {
        return false;
      } else if (m === undefined && link.solids.length > 0) {
        return false;
      }
    }
    return hasRootMass;
  })();

  const rawAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<{
    readonly position: IAutoMovieVector3;
    readonly rotation: ReturnType<typeof AutoMovieGeometryQuaternion.identity>;
    readonly linear: IAutoMovieVector3;
    readonly angular: IAutoMovieVector3;
  }> => {
    const record: IAutoMovieResolvedMass = recordAt(second, side)!;
    const there: ReturnType<IMassReader> = massOf(record.bodies)(second, side);
    if (!there.success) return there;
    const { pose, mass } = there.value;
    const { root, velocity } = pose.bodies.find((one) => one.body === body)!;
    const { rotation, angular } = turned.value.read(second, side, {
      rotation: root.rotation,
      angular: velocity!.angular,
    });
    if (isRootOriginMass && record.bodies.length === 1) {
      return {
        success: true,
        value: {
          position: NONE,
          rotation,
          linear: NONE,
          angular,
        },
      };
    }
    const { place: seen } = relativeMotion(
      { at: root, velocity: velocity! },
      {
        at: {
          position: mass.centre,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        velocity: { linear: mass.velocity, angular: NONE },
      },
    );
    const outward = ([x, y, z]: Float64Array): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(rotation, {
        x: x!,
        y: y!,
        z: z!,
      });
    const arm: IAutoMovieVector3 = outward(seen.values);
    const swing: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.cross(angular, arm),
      AutoMovieGeometryMath.radians(1),
    );
    // Fit only the root relative to the centre. Its known cubics are added
    // below, retaining their acceleration without sampling the pose at each knot.
    return {
      success: true,
      value: {
        position: AutoMovieGeometryVector3.scale(arm, -1),
        rotation,
        linear: AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.scale(swing, -1),
          outward(seen.rates),
        ),
        angular,
      },
    };
  };

  // Where a carried body joins or leaves a common mass, `joinMass` uses the carried body's
  // place in `pieces` while `arm` shifts with the root. Smoothly decay any tiny boundary
  // discrepancy over the opening of the new phase so the root curve stays C0-continuous.
  const seamBlends: {
    readonly start: number;
    readonly end: number;
    readonly jump: IAutoMovieVector3;
  }[] = [];
  for (let i: number = 1; i < masses.length; ++i) {
    const prev: IAutoMovieResolvedMass = masses[i - 1]!;
    const next: IAutoMovieResolvedMass = masses[i]!;
    if (sameInt32(prev.bodies, next.bodies)) continue;
    const at: number = next.interval.start;
    if (at <= interval.start || at >= interval.end) continue;
    if (prev.interval.end !== at) continue;
    const leftRaw = rawAt(at, "left");
    if (!leftRaw.success) return leftRaw;
    const rightRaw = rawAt(at, "right");
    if (!rightRaw.success) return rightRaw;
    const jump: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.add(
        readMass(prev, at, "left").value,
        leftRaw.value.position,
      ),
      AutoMovieGeometryVector3.add(
        readMass(next, at, "right").value,
        rightRaw.value.position,
      ),
    );
    // Skip machine-zero continuity seams (<= 1e-12 m numerical noise) where no visible discontinuity exists.
    if (AutoMovieGeometryVector3.length(jump) <= 1e-12) continue;
    const span: number = next.interval.end - at;
    if (!(span > 0)) continue;
    const dur: number = Math.min(span, 0.1);
    seamBlends.push({ start: at, end: at + dur, jump });
  }

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ReturnType<typeof relativeMotion>> => {
    const raw = rawAt(second, side);
    if (!raw.success) return raw;
    let { position, linear } = raw.value;
    for (let i: number = 0; i < seamBlends.length; ++i) {
      const { start, end, jump } = seamBlends[i]!;
      const inside: boolean =
        side === "left"
          ? start < second && second <= end
          : start <= second && second < end;
      if (!inside) continue;
      const dur: number = end - start;
      const u: number = (second - start) / dur;
      const oneMinusU: number = 1 - u;
      // C1 Hermite step: h(0)=1, h'(0)=0, h(1)=0, h'(1)=0.
      const h: number = oneMinusU * oneMinusU * (1 + 2 * u);
      const dh: number = (-6 * u * oneMinusU) / dur;
      position = AutoMovieGeometryVector3.addScaled(position, jump, h);
      linear = AutoMovieGeometryVector3.addScaled(linear, jump, dh);
    }
    const value: ReturnType<typeof relativeMotion> = relativeMotion(WORLD, {
      at: { position, rotation: raw.value.rotation },
      velocity: { linear, angular: raw.value.angular },
    });
    if (
      timed.begin !== 0 && second === interval.start && side === "right" &&
      second === timed.schedule.seconds[timed.begin]
    ) {
      const before = findPieces(pieces, body, second, "left");
      if (
        before?.holder === -1 &&
        before.attitude !== null &&
        before.interval.start < second
      ) {
        // A cut inside a cubic leaves a quaternion of length r, not exactly one.
        // Carry r and its derivative into r q and r' q + r q', keeping the
        // orientation and angular velocity of the new motion.
        const prior = new Float64Array(4);
        const rates = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(
          before.attitude,
          second,
          "left",
          prior,
          rates,
          0,
        );
        const length: number = Math.sqrt(
          prior.reduce((sum, x) => sum + x * x, 0),
        );
        const radial: number = prior.reduce((sum, x, i) => sum + x * rates[i]!, 0) /
          length;
        const { attitude } = value;
        for (let i: number = 0; i < 4; ++i) {
          attitude.rates[i] =
            length * attitude.rates[i]! + radial * attitude.values[i]!;
          attitude.values[i]! *= length;
        }
      }
    }
    return { success: true, value };
  };
  // What its acceleration is wrong by moves the load on the contacts aside, by the height of the mass for each fall.
  const { gravity, tolerance } = staging.staging;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const heights: readonly number[] = masses.flatMap((record) => {
    const { value }: { readonly value: IAutoMovieVector3 } = readMass(
      record,
      record.interval.start,
      "right",
    );
    return phases.filter(({ phase }) => phase === record.phase).flatMap(
      ({ contacts }) =>
        contacts.flatMap(({ at: { corners } }) =>
          corners.map(
            (corner) => Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(value, corner), gravity)) / fall,
          ),
        ),
    );
  });
  // What its turning is wrong by asks the contacts for a moment, which moves the load aside as well. Nothing
  // resists a turn about any line by more than half of the sum of its inertias about three square ones.
  let turning: number = Infinity;
  if (fall > 0)
    for (const record of masses) {
      if (!phases.some(({ phase, contacts }) => phase === record.phase && contacts.length > 0)) continue;
      const there: ReturnType<IMassReader> = massOf(record.bodies)(record.interval.start, "right");
      if (!there.success) return there;
      const { pose, masses: swept } = there.value;
      const [x, y, z]: Float64Array = inertiaOfMasses(swept, pose.bodies, body);
      turning = Math.min(turning, (2 * record.mass * fall * tolerance.distance) / (x! + y! + z!));
    }
  const fitted: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval,
    // Fit the offset on the same instants as the mass path in wayOfMass.
    joinSolvedBends: true,
    bends: [
      ...bendsOf(staging, pieces, phases.flatMap(({ bodies }) => bodies), body),
      ...masses.flatMap((record) => [record.interval.start, record.interval.end]),
      ...seamBlends.map(({ end }) => end),
      ...turned.value.bends,
    ],
    read,
    tolerance,
    ...(fall > 0 && heights.length > 0 ? { acceleration: (tolerance.distance * fall) / Math.max(...heights) } : {}),
    ...(turning < Infinity ? { turning: AutoMovieGeometryMath.degrees(turning) } : {}),
    name: `The root of ${staging.bodies[body]!.id}`,
    tell: passes.tell,
  });
  if (!fitted.success) return fitted;
  const centre: IAutoMovieStagedCurve = chainCurves(
    masses.map((record) =>
      cutCurve(record.centre, record.interval.start, record.interval.end),
    ),
  );
  const unloadedEdges = turned.value.unloadedEdges.map((edge) => {
    const side: AutoMovieCompilerSide = edge.sign < 0 ? "left" : "right";
    if (edge.second < interval.start || edge.second > interval.end) return edge;
    if (edge.second === interval.start && side === "left") return edge;
    if (edge.second === interval.end && side === "right") return edge;
    const sampled = read(edge.second, side);
    return sampled.success
      ? { ...edge, exact: sampled.value.attitude }
      : edge;
  });
  return {
    success: true,
    value: {
      place: addCurves(centre, fitted.value.place),
      attitude: clampUnloadedAttitude(fitted.value.attitude, unloadedEdges),
    },
    ...(fitted.warnings?.length ? { warnings: fitted.warnings } : {}),
  };
}

function sameInt32(a: Int32Array, b: Int32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}
