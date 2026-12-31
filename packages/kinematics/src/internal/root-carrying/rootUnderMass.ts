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
import { isOneSecond } from "../curve-writing/isOneSecond";
import { trimInstants } from "../curve-writing/trimInstants";
import { WORLD } from "../frame-moving/WORLD";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { SHORTER } from "../least-work/SHORTER";
import { addCurves } from "../least-work/addCurves";
import { curveStretch } from "../least-work/curveStretch";
import { curveVariation } from "../least-work/curveVariation";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { openFit } from "../least-work/openFit";
import { standRates } from "../least-work/standRates";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import type { IMassGroup } from "../mass-leading/IMassGroup";
import type { IMassReader } from "../mass-leading/IMassReader";
import { inertiaOfMasses } from "../mass-leading/inertiaOfMasses";
import { massDuring } from "../mass-leading/massDuring";
import { prepareMassReaders } from "../mass-leading/prepareMassReaders";
import { readMass } from "../mass-leading/readMass";
import type { RateBound } from "../mass-movement/RateBound";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { prepareIncoming } from "../strike-resolving/prepareIncoming";
import { boundOwnTurn } from "./boundOwnTurn";
import { clampUnloadedAttitude } from "./clampUnloadedAttitude";
import { easeLength } from "./easeLength";
import { prepareArmBound } from "./prepareArmBound";
import { prepareTurnBearing } from "./prepareTurnBearing";
import { turnRoot } from "./turnRoot";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Part of the tolerance of an angle that the correction beside a flight may add to that of the fit. */
const UNSEEN: number = 0.1;

/**
 * Place the root of a body so that the common mass of its group goes the way that was found.
 *
 * The joints stay as they are, so the centre keeps its place as the root sees it. The root is
 * the way of the centre less that place, turned as the root is, and its velocity follows from
 * the same sum.
 *
 * What the root lies off the centre is no cubic. Between two bends the rates of the joints, of the turn and of
 * the seams bound it, so the fit keeps the tolerance there too, and that of the acceleration. A time without a
 * bound is told.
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
    const there: ReturnType<IMassReader<IMassReader.IMoved>> = (massOf.moved ?? massOf)(record.bodies)(second, side);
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

  // The common mass reads a joining or leaving body at its place in `pieces`, while this round
  // moves the root. So the root jumps there by its own shift times the share of that body in the
  // mass. The next round starts nearer, and what is left at the end is measured with the movement.
  // The offset runs out over the whole phase. Over a time T it adds an acceleration of up to
  // 6 |jump| / T², which only falls as T grows, while the offset itself never passes |jump|.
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
    // Up to 1e-12 m is the rounding of places some metres from the origin.
    if (AutoMovieGeometryVector3.length(jump) <= 1e-12) continue;
    if (next.interval.end <= at) continue;
    seamBlends.push({ start: at, end: next.interval.end, jump });
  }

  const limit: number = UNSEEN * AutoMovieGeometryMath.radians(staging.staging.tolerance.angle);
  const known: readonly number[] = secondsWithin(interval, [
    ...bendsOf(staging, pieces, phases.flatMap(({ bodies }) => bodies), body),
    ...masses.flatMap((record) => [record.interval.start, record.interval.end]),
    ...turned.value.bends,
  ]);
  // A cut inside a cubic leaves a quaternion of another length than one, from which the new curve goes on.
  const lookup = boundOwnTurn.prepare(pieces);
  const cut: IAutoMovieResolvedPieces | null = timed.begin !== 0 && interval.start === timed.schedule.seconds[timed.begin]
    ? lookup.original(body, interval.start, "left")
    : null;
  const eased: IAutoMovieStagedCurve | null =
    cut !== null && cut.holder === -1 && cut.attitude !== null && cut.interval.start < interval.start && interval.start < interval.end
      ? easeLength(
          cut.attitude,
          {
            start: interval.start,
            end: known.find((second) => second > interval.start && !isOneSecond(interval.start, second)) ?? interval.end,
          },
          limit / 2,
        )
      : null;
  const bends: readonly number[] = secondsWithin(interval, [
    ...known,
    ...(eased === null ? [] : [eased.times[1]!]),
    ...requestedInstants(passes),
  ]);
  const armBound: ReturnType<typeof prepareArmBound> = prepareArmBound(timed, pieces, body);
  // Keep the original incoming values already read by the fit. Reading
  // them back from a cubic at its far end can lose an exact zero.
  let releases: Map<number, ReturnType<typeof relativeMotion>["attitude"] | undefined> | undefined;
  for (const { sign, second } of turned.value.unloadedEdges)
    if (sign < 0) (releases ??= new Map()).set(second, undefined);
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
    if (eased !== null && second < eased.times[1]!) {
      // The length r of the numbers and its rate give r q and r' q + r q', so the
      // orientation and the angular velocity of the new motion stay.
      const length: Float64Array = new Float64Array(1);
      const radial: Float64Array = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(eased, second, side, length, radial, 0);
      const { attitude } = value;
      for (let i: number = 0; i < 4; ++i) {
        attitude.rates[i] =
          length[0]! * attitude.rates[i]! + radial[0]! * attitude.values[i]!;
        attitude.values[i]! *= length[0]!;
      }
    }
    if (side === "left" && releases?.has(second)) releases.set(second, value.attitude);
    return { success: true, value };
  };
  /**
   * Bound the offset and the turn over a part, by the product rule of what `read` puts together. The bends that name one
   * instant are taken as one second.
   */
  const bound = (kind: "place" | "attitude", start: number, end: number): Float64Array | null => {
    const part: IAutoMovieMotionInterval | null = trimInstants(bends, { start, end });
    if (part === null) return SHORTER;
    const turn: Float64Array | null = turned.value.bound(part, () => boundOwnTurn(staging, pieces, body, part, lookup));
    if (turn === null) return null;
    if (kind === "attitude") {
      if (eased === null || part.start >= eased.times[1]!) return turn;
      const stretch: ReturnType<typeof curveStretch> = curveStretch(eased, part);
      return stretch === null ? SHORTER : multiplyVariation(curveVariation(stretch), turn);
    }
    const { bodies }: IAutoMovieResolvedMass = recordAt(part.start + (part.end - part.start) / 2, "right")!;
    const arm: RateBound = isRootOriginMass && bodies.length === 1
      ? standRates(0)
      : armBound(bodies, part);
    if (arm === null || arm === "shorter") return arm && SHORTER;
    const place: Float64Array = multiplyVariation(turn, arm.place);
    for (const { start: from, end: to, jump } of seamBlends) {
      if (part.start < from || to < part.end) continue;
      const far: number = AutoMovieGeometryVector3.length(jump);
      const seconds: number = to - from;
      // The greatest values of (1 - u)² (1 + 2 u) and of its rates.
      place[0]! += far;
      place[1]! += (3 * far) / (2 * seconds);
      place[2]! += (6 * far) / (seconds * seconds);
      place[3]! += (12 * far) / (seconds * seconds * seconds);
    }
    return place;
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
      const there: ReturnType<IMassReader<IMassReader.ITurned>> = (massOf.turned ?? massOf)(record.bodies)(record.interval.start, "right");
      if (!there.success) return there;
      const { pose, masses: swept } = there.value;
      const [x, y, z]: Float64Array = inertiaOfMasses(swept, pose.bodies, body);
      turning = Math.min(turning, (2 * record.mass * fall * tolerance.distance) / (x! + y! + z!));
    }
  const fitted: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval,
    // Fit the offset on the same instants as the mass path in wayOfMass.
    joinSolvedBends: true,
    bends,
    read,
    tolerance,
    bound,
    open: ({ start, end }) => passes.tell(
      openFit(
        `the root of ${staging.bodies[body]!.id}`,
        tolerance.distance,
        start,
        end,
        "AutoMovieKinematicsStepPlaying.move",
      ),
      start,
    ),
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
  return {
    success: true,
    value: {
      place: addCurves(centre, fitted.value.place),
      attitude: clampUnloadedAttitude(
        fitted.value.attitude,
        turned.value.unloadedEdges,
        limit,
        releases,
      ),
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
