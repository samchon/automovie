import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassProof } from "../../services/AutoMovieKinematicsMassProof";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingReader } from "./IBearingReader";
import type { IMassLoad } from "./IMassLoad";
import type { IMassLoadModel } from "./IMassLoadModel";
import type { IMassMargin } from "./IMassMargin";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import type { IMassVariation } from "./IMassVariation";
import { MASS_PROOF } from "./MASS_PROOF";
import { boundMassVariation } from "./boundMassVariation";
import { findCommonWay } from "./findCommonWay";
import { findMassMargin } from "./findMassMargin";
import { keepsForces } from "./keepsForces";
import { listMassParts } from "./listMassParts";
import { listMovementKnots } from "./listMovementKnots";
import { modelMassLoad } from "./modelMassLoad";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { proveMassLoads } from "./proveMassLoads";
import { readContactAt } from "./readContactAt";
import { readLinkFrame } from "./readLinkFrame";
import { readMassParts } from "./readMassParts";
import { refuseMass } from "./refuseMass";

/** Part of a phase below which a stretch that no bound has settled is read at its ends. */
const SHORTEST: number = AutoMovieGeometryMath.pow(2, -12);

/**
 * Bound the reserve of a movement over a phase.
 *
 * The phase is cut at the knots of all curves. Each stretch is told by the bodies at both
 * of its ends and by bounds of their rates between. A stretch that this does not settle is
 * halved, which divides what the ends leave out by sixteen and by four. It is settled when
 * its bound is `enough`, when an end alone shows that it is not, or when the bound lies
 * within `tolerance` of the reserve at an end. A load that moves its place by no more than
 * that settles it too, unless its ends hold and the bound does not: friction that is nearly
 * used up loses much more of the reserve to a small turn than the place of the load moves. Where
 * rounding is more than all else that is left out, halving helps no more, and the ends are read.
 *
 * With a `border` a stretch also has to lie on one side of it. One whose ends lie on both
 * sides is halved, one above ends as soon as its bound is, and one below ends when what the
 * reserve can gain from an end does not reach the border.
 *
 * Contacts that all go one way without a turn are taken at rest, and the load is told
 * against them. Contacts that turn or part from each other, or whose stated force, slip or axle
 * changes, are read at the ends alone, of stretches in which the load runs straight up to `tolerance`. What such contacts can bear
 * between the ends is not bounded.
 */
export function proveMassSupport(
  { staging, schedule, pieces, bodies, phase, within, applied, tolerance, enough = Infinity, border, cuts }: AutoMovieKinematicsMassProof.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassProof.IReserve[]> {
  const { interval } = schedule.phases[phase]!;
  const { gravity } = staging.staging;
  const read = AutoMovieKinematicsContactReading.read({
    staging,
    schedule,
    pieces,
    bodies,
    phase,
  });
  // Contacts that are only assumed prove nothing.
  if (!read.success) return { ...read, value: null };
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = read.value;
  if (!contacts.length)
    return refuseMass(MASS_PROOF, "missing", phase, "At least one contact", `Nothing bears the bodies in phase ${phase}, and a flight has no reserve.`, "Ask only for a phase in which something bears the bodies.");
  const unknown: AutoMovieKinematicsMassMovement.IContact | undefined = contacts.find(
    ({ at }) => at.normal && at.friction === null,
  );
  if (unknown)
    return refuseMass(MASS_PROOF, "missing", unknown.at.relation, "A coefficient of friction", `Relation ${unknown.at.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");
  const listed: IAutoMovieStagingResult<readonly IMassPart[]> = listMassParts(
    staging,
    bodies,
  );
  if (!listed.success) return listed;
  const parts: readonly IMassPart[] = listed.value;

  const way: IAutoMovieStagedCurve | null | undefined = contacts.every(
    (contact) => keepsForces(contact, interval),
  )
    ? findCommonWay(contacts)
    : undefined;
  const steady: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
    (contact) =>
      readContactAt(contact, { begin: interval.start, end: interval.end }, 0),
  );
  const bearing: IBearingReader = prepareBearingReader(
    steady,
    gravity,
    tolerance,
  );
  const corners: readonly Vector[] = contacts.flatMap(({ at }) => at.corners);
  const mass: number = parts.reduce((sum, part) => sum + part.mass, 0);
  const weight: number = V.length(gravity) * mass;
  // One margin serves the whole phase, since the contacts rest in it.
  let found: IMassMargin | null | undefined;
  const margin = (): IMassMargin | null =>
    (found === undefined
      ? (found = findMassMargin(bearing, steady, V.scale(gravity, -mass)))
      : found);
  const look = (
    stretch: IAutoMovieMotionInterval,
    second: number,
  ): IAutoMovieStagingResult<IMassReading> =>
    readMassParts(
      parts,
      prepareBodyPlacing(MASS_PROOF, staging, pieces, stretch, second, true),
    );

  const reserves: AutoMovieKinematicsMassProof.IReserve[] = [];
  const answer = (
    at: IAutoMovieMotionInterval,
    reserve: number,
    [begin, finish]: IEnds,
    by: "proof" | "samples",
  ): void => {
    const last: AutoMovieKinematicsMassProof.IReserve | undefined = reserves.at(
      -1,
    );
    if (last?.reserve === reserve && last.by === by)
      reserves[reserves.length -
        1] =
        { ...last, interval: { start: last.interval.start, end: at.end } };
    else reserves.push({ interval: at, reserve, worst: begin <= finish ? at.start : at.end, by });
  };
  const divided = (ends: IEnds): boolean => border !== undefined &&
    Math.min(...ends) < border &&
    Math.max(...ends) >= border;

  const more: readonly (IAutoMovieStagedCurve | null | undefined)[] = [
    ...applied.flatMap(({ force, moment, at }) => [force, moment, at]),
    ...contacts.flatMap(({ moves, load, slides, passes }) => [moves?.place, moves?.attitude, load, ...(slides ?? []).map((
      { against },
    ) => against), passes?.along, passes?.least, passes?.most]),
  ];
  const knots: readonly number[] = listMovementKnots(
    staging,
    pieces,
    bodies,
    more.filter((curve) => !!curve),
    within ?? interval,
    cuts,
  );
  for (const [index, end] of knots.slice(1).entries()) {
    const whole: IAutoMovieMotionInterval = { start: knots[index]!, end };
    const opened: IAutoMovieStagingResult<IMassReading> = look(
      whole,
      whole.start,
    );
    if (!opened.success) return opened;
    const closed: IAutoMovieStagingResult<IMassReading> = look(whole, end);
    if (!closed.success) return closed;
    const open: IStretch[] = [
      { interval: whole, begin: opened.value, finish: closed.value },
    ];
    for (
      let stretch: IStretch | undefined = open.pop();
      stretch;
      stretch = open.pop()
    ) {
      const { interval: at, begin, finish } = stretch;
      const bounds: IAutoMovieStagingResult<readonly IMassVariation[]> = boundMassVariation(
        staging,
        pieces,
        parts,
        at,
      );
      if (!bounds.success) return bounds;
      const model: IMassLoadModel = modelMassLoad(
        parts,
        gravity,
        applied,
        at,
        begin,
        finish,
        bounds.value,
        way ?? null,
      );
      const { controls, about, force, moment, rounding } = model;

      // By how far the errors, and the changes between the ends, can move the place that is pressed.
      const arm: number = Math.max(
        ...corners.map((corner) => V.distance(corner, about)),
      );
      const left: number = weight - force;
      const loss: number = left > 0 ? (moment + arm * force) / left : Infinity;
      const leave = (from: (order: number) => IMassLoad): number => (left > 0
        ? Math.max(...controls.map((one, order) => V.distance(one.moment, from(order).moment) + arm * V.distance(one.force, from(order).force))) / left
        : Infinity);
      const [first, last]: readonly [IMassLoad, IMassLoad] = [
        controls[0]!,
        controls.at(-1)!,
      ];
      const rounded: number = left > 0
        ? (rounding.moment + arm * rounding.force) / left
        : 0;
      const shortest: boolean = at.end - at.start <= SHORTEST * (interval.end -
        interval.start)
        || (rounded > 0 && rounded >= loss - rounded + leave(() => first));
      if (way === undefined) {
        const straight = (order: number): IMassLoad => {
          const part: number = order / (controls.length - 1);
          return {
            force: V.addScaled(V.scale(first.force, 1 - part), last.force, part),
            moment: V.addScaled(
              V.scale(first.moment, 1 - part),
              last.moment,
              part,
            ),
          };
        };
        if (shortest || loss + leave(straight) <= tolerance) {
          const sampled: IAutoMovieStagingResult<IEnds> = sampleMovingContacts(
            contacts,
            gravity,
            tolerance,
            at,
            model,
          );
          if (!sampled.success) return sampled;
          if (shortest || divided(sampled.value) === false) {
            answer(at, Math.min(...sampled.value), sampled.value, "samples");
            continue;
          }
        }
      } else {
        const opens: IAutoMovieStagingResult<number> = proveMassLoads(
          bearing,
          [first],
          about,
          0,
          0,
        );
        if (!opens.success) return opens;
        const closes: IAutoMovieStagingResult<number> = proveMassLoads(
          bearing,
          [last],
          about,
          0,
          0,
        );
        if (!closes.success) return closes;
        const ends: IEnds = [opens.value, closes.value];
        const least: number = Math.min(...ends);
        if (
          enough < Infinity &&
          (least === -Infinity ? loss <= tolerance : least + loss < enough)
        ) {
          answer(at, least + loss, ends, "proof");
          continue;
        }
        // No second between the ends has more than an end and all that the load can change from there.
        const below = (line: number): boolean => [first, last].some(
          (load, order): boolean => {
            const gain: number = loss + leave(() => load);
            return ends[order] === -Infinity
              ? gain <= tolerance
              : ends[order]! + gain < line;
          },
        );
        if (
          loss < Infinity &&
          divided(ends) === false &&
          (border === undefined ||
          least >= border ||
          below(border))
        ) {
          const near: boolean = loss + leave(() => first) <= tolerance;
          const holds: boolean = least >= enough;
          // With less than this the stretch is halved, so the search ends at the first load that has less.
          const needed: number = border !== undefined && least >= border
            ? border
            : near && !holds
              ? -Infinity
              : Math.min(
                  border === undefined || holds ? enough : Infinity,
                  least - tolerance,
                );
          const proved: IAutoMovieStagingResult<number> = proveMassLoads(
            bearing,
            opens.value <= closes.value ? controls : controls.slice().reverse(),
            about,
            force,
            moment,
            needed,
            margin,
          );
          if (!proved.success) return proved;
          const known: boolean = proved.value === least ||
            least - proved.value <= tolerance ||
            (near &&
            !holds &&
            proved.value > -Infinity);
          if (
            border === undefined
              ? proved.value >= enough || known
              : least < border
                ? known
                : proved.value >= border
          ) {
            answer(at, proved.value, ends, "proof");
            continue;
          }
        }
        if (shortest) {
          answer(at, least, ends, "samples");
          continue;
        }
      }
      const middle: number = (at.start + at.end) / 2;
      const between: IAutoMovieStagingResult<IMassReading> = look(at, middle);
      if (!between.success) return between;
      open.push(
        {
          interval: { start: middle, end: at.end },
          begin: between.value,
          finish,
        },
        {
          interval: { start: at.start, end: middle },
          begin,
          finish: between.value,
        },
      );
    }
  }
  return { success: true, value: reserves };
}

/** The reserve at both ends of a stretch, metres. */
type IEnds = readonly [first: number, last: number];

/** A stretch of the phase that is still open, with the movement at both of its ends. */
interface IStretch {
  readonly interval: IAutoMovieMotionInterval;
  readonly begin: IMassReading;
  readonly finish: IMassReading;
}

/** Read the reserve over contacts that turn, part from each other or change their forces, at both ends of a stretch. */
function sampleMovingContacts(
  contacts: readonly AutoMovieKinematicsMassMovement.IContact[],
  gravity: Vector,
  tolerance: number,
  { start, end }: IAutoMovieMotionInterval,
  { controls, about }: IMassLoadModel,
): IAutoMovieStagingResult<IEnds> {
  const readEnd = (last: boolean): IAutoMovieStagingResult<number> => {
    const placed: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
      (contact) => {
        const { moves } = contact;
        const at: AutoMovieKinematicsMassSupport.IContact = readContactAt(
          contact,
          { begin: start, end },
          last ? end - start : 0,
        );
        const read: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
        if (moves?.place)
          Cubic.readStagedCurve(moves.place, last ? end : start, last ? "left" : "right", read, undefined, 0);
        if (moves?.attitude)
          Cubic.readStagedCurve(moves.attitude, last ? end : start, last ? "left" : "right", read, undefined, 3);
        const { position, rotation: turned }: IAutoMovieRigidTransform = readLinkFrame(
          read,
          0,
        );
        const rotation: IAutoMovieQuaternion = Q.normalize(turned);
        return {
          ...at,
          corners: at.corners.map(Rigid.preparePoint({ position, rotation })),
          habit: at.habit && at.habit.map(Rigid.preparePoint({ position, rotation })),
          normal: at.normal && Q.rotateVector(rotation, at.normal),
        };
      },
    );
    return prepareBearingReader(placed, gravity, tolerance).read(
      controls.at(last ? -1 : 0)!,
      about,
    );
  };
  const first: IAutoMovieStagingResult<number> = readEnd(false);
  if (!first.success) return first;
  const last: IAutoMovieStagingResult<number> = readEnd(true);
  if (!last.success) return last;
  return { success: true, value: [first.value, last.value] };
}
