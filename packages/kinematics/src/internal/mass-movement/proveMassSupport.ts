import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedContact,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassProof } from "../../services/AutoMovieKinematicsMassProof";
import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";
import type { IMassLoadModel } from "./IMassLoadModel";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import type { IMassVariation } from "./IMassVariation";
import { MASS_PROOF } from "./MASS_PROOF";
import { boundMassVariation } from "./boundMassVariation";
import { findCommonWay } from "./findCommonWay";
import { listMassParts } from "./listMassParts";
import { listMovementKnots } from "./listMovementKnots";
import { modelMassLoad } from "./modelMassLoad";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { proveMassLoads } from "./proveMassLoads";
import { readLinkFrame } from "./readLinkFrame";
import { readMassParts } from "./readMassParts";
import { refuseMass } from "./refuseMass";

/** Part of a phase below which a stretch that no bound has settled is read at its ends. */
const SHORTEST: number = AutoMovieGeometryMath.pow(2, -12);

/** A stretch of the phase that is still open, with the movement at both of its ends. */
interface IStretch {
  readonly interval: IAutoMovieMotionInterval;
  readonly begin: IMassReading;
  readonly finish: IMassReading;
}

/**
 * Bound the reserve of a movement over a phase.
 *
 * The phase is cut at the knots of all curves. Each stretch is told by the bodies at both
 * of its ends and by bounds of their rates between. A stretch that this does not settle is
 * halved, which divides what the ends leave out by sixteen and by four. It is settled when
 * its bound is `enough`, when an end alone shows that it is not, or when the bound lies
 * within `tolerance` of the reserve at an end.
 *
 * Contacts that all go one way without a turn are taken at rest, and the load is told
 * against them. Contacts that turn or part from each other are read at the ends alone, of
 * stretches in which the load runs straight up to `tolerance`. What such contacts can bear
 * between the ends is not bounded.
 */
export function proveMassSupport(
  { staging, schedule, pieces, bodies, phase, applied, tolerance, enough = Infinity }: AutoMovieKinematicsMassProof.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassProof.IReserve[]> {
  const { interval } = schedule.phases[phase]!;
  const { gravity } = staging.staging;
  const read: IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IContact[]> =
    AutoMovieKinematicsContactReading.read({ staging, schedule, pieces, bodies, phase });
  if (!read.success) return read;
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = read.value;
  if (!contacts.length)
    return refuseMass(MASS_PROOF, "missing", phase, "At least one contact", `Nothing bears the bodies in phase ${phase}, and a flight has no reserve.`, "Ask only for a phase in which something bears the bodies.");
  const unknown: AutoMovieKinematicsMassMovement.IContact | undefined = contacts.find(({ at }) => at.normal && at.friction === null);
  if (unknown)
    return refuseMass(MASS_PROOF, "missing", unknown.at.relation, "A coefficient of friction", `Relation ${unknown.at.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");
  const listed: IAutoMovieStagingResult<readonly IMassPart[]> = listMassParts(staging, bodies);
  if (!listed.success) return listed;
  const parts: readonly IMassPart[] = listed.value;

  const way: IAutoMovieStagedCurve | null | undefined = findCommonWay(contacts);
  const bearing: IBearingReader = prepareBearingReader(contacts.map(({ at }) => at), gravity, tolerance);
  const corners: readonly Vector[] = contacts.flatMap(({ at }) => at.corners);
  const weight: number = V.length(gravity) * parts.reduce((sum, { mass }) => sum + mass, 0);
  const look = (stretch: IAutoMovieMotionInterval, second: number): IAutoMovieStagingResult<IMassReading> =>
    readMassParts(parts, prepareBodyPlacing(MASS_PROOF, staging, pieces, stretch, second, true));

  const reserves: AutoMovieKinematicsMassProof.IReserve[] = [];
  const answer = (at: IAutoMovieMotionInterval, reserve: number, by: "proof" | "samples"): void => {
    const last: AutoMovieKinematicsMassProof.IReserve | undefined = reserves.at(-1);
    if (last?.reserve === reserve && last.by === by)
      reserves[reserves.length - 1] = { ...last, interval: { start: last.interval.start, end: at.end } };
    else reserves.push({ interval: at, reserve, by });
  };

  const more: readonly (IAutoMovieStagedCurve | null | undefined)[] = [
    ...applied.flatMap(({ force, moment, at }) => [force, moment, at]), ...contacts.flatMap(({ moves }) => [moves?.place, moves?.attitude]),
  ];
  const knots: readonly number[] = listMovementKnots(staging, pieces, bodies, more.filter((curve) => !!curve), interval);
  for (const [index, end] of knots.slice(1).entries()) {
    const whole: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const opened: IAutoMovieStagingResult<IMassReading> = look(whole, whole.start);
    if (!opened.success) return opened;
    const closed: IAutoMovieStagingResult<IMassReading> = look(whole, end);
    if (!closed.success) return closed;
    const open: IStretch[] = [{ interval: whole, begin: opened.value, finish: closed.value }];
    for (let stretch: IStretch | undefined = open.pop(); stretch; stretch = open.pop()) {
      const { interval: at, begin, finish } = stretch;
      const bounds: IAutoMovieStagingResult<readonly IMassVariation[]> = boundMassVariation(staging, pieces, parts, at);
      if (!bounds.success) return bounds;
      const model: IMassLoadModel = modelMassLoad(parts, gravity, applied, at, begin, finish, bounds.value, way ?? null);
      const { controls, about, force, moment } = model;
      const shortest: boolean = at.end - at.start <= SHORTEST * (interval.end - interval.start);

      // By how far the errors, and the changes between the ends, can move the place that is pressed.
      const arm: number = Math.max(...corners.map((corner) => V.distance(corner, about)));
      const left: number = weight - force;
      const loss: number = left > 0 ? (moment + arm * force) / left : Infinity;
      const leave = (from: (order: number) => IMassLoad): number => (left > 0
        ? Math.max(...controls.map((one, order) => V.distance(one.moment, from(order).moment) + arm * V.distance(one.force, from(order).force))) / left
        : Infinity);
      const [first, last]: readonly [IMassLoad, IMassLoad] = [controls[0]!, controls.at(-1)!];
      if (way === undefined) {
        const straight = (order: number): IMassLoad => {
          const part: number = order / (controls.length - 1);
          return { force: V.addScaled(V.scale(first.force, 1 - part), last.force, part), moment: V.addScaled(V.scale(first.moment, 1 - part), last.moment, part) };
        };
        if (shortest || loss + leave(straight) <= tolerance) {
          const sampled: IAutoMovieStagingResult<number> = sampleMovingContacts(contacts, gravity, tolerance, at, model);
          if (!sampled.success) return sampled;
          answer(at, sampled.value, "samples");
          continue;
        }
      } else {
        const ends: IAutoMovieStagingResult<number> = proveMassLoads(bearing, [first, last], about, 0, 0);
        if (!ends.success) return ends;
        if (enough < Infinity && (ends.value === -Infinity ? loss <= tolerance : ends.value + loss < enough)) {
          answer(at, ends.value + loss, "proof");
          continue;
        }
        if (loss < Infinity) {
          const proved: IAutoMovieStagingResult<number> = proveMassLoads(bearing, controls, about, force, moment);
          if (!proved.success) return proved;
          if (proved.value >= enough || ends.value - proved.value <= tolerance || loss + leave(() => first) <= tolerance) {
            answer(at, proved.value, "proof");
            continue;
          }
        }
        if (shortest) {
          answer(at, ends.value, "samples");
          continue;
        }
      }
      const middle: number = (at.start + at.end) / 2;
      const between: IAutoMovieStagingResult<IMassReading> = look(at, middle);
      if (!between.success) return between;
      open.push(
        { interval: { start: middle, end: at.end }, begin: between.value, finish },
        { interval: { start: at.start, end: middle }, begin, finish: between.value },
      );
    }
  }
  return { success: true, value: reserves };
}

/** Read the least reserve over contacts that turn or part from each other, at both ends of a stretch. */
function sampleMovingContacts(
  contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
  gravity: Vector,
  tolerance: number,
  { start, end }: IAutoMovieMotionInterval,
  { controls, about }: IMassLoadModel,
): IAutoMovieStagingResult<number> {
  let least: number = Infinity;
  for (const last of [false, true]) {
    const placed: readonly IAutoMovieResolvedContact[] = contacts.map(({ at, moves }) => {
      const read: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
      if (moves?.place) Cubic.readStagedCurve(moves.place, last ? end : start, last ? "left" : "right", read, undefined, 0);
      if (moves?.attitude) Cubic.readStagedCurve(moves.attitude, last ? end : start, last ? "left" : "right", read, undefined, 3);
      const { position, rotation: turned }: IAutoMovieRigidTransform = readLinkFrame(read, 0);
      const rotation: IAutoMovieQuaternion = Q.normalize(turned);
      return {
        ...at, corners: at.corners.map(Rigid.preparePoint({ position, rotation })),
        habit: at.habit && at.habit.map(Rigid.preparePoint({ position, rotation })), normal: at.normal && Q.rotateVector(rotation, at.normal),
      };
    });
    const reserve: IAutoMovieStagingResult<number> = prepareBearingReader(placed, gravity, tolerance).read(controls.at(last ? -1 : 0)!, about);
    if (!reserve.success) return reserve;
    least = Math.min(least, reserve.value);
  }
  return { success: true, value: least };
}
