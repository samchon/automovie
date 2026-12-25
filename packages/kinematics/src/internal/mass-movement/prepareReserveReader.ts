import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMovementPart } from "../least-work/IMovementPart";
import type { IBearingReader } from "./IBearingReader";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import type { IReserveReader } from "./IReserveReader";
import { MASS_READING } from "./MASS_READING";
import { listMassParts } from "./listMassParts";
import { listMovementParts } from "./listMovementParts";
import { placeContactAt } from "./placeContactAt";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBodyPlacing } from "./prepareBodyPlacing";
import { prepareBoundedFeasibility } from "./prepareBoundedFeasibility";
import { readMassLoad } from "./readMassLoad";
import { readBodyValues } from "./readBodyValues";
import { readMassParts } from "./readMassParts";
import { refuseMass } from "./refuseMass";
import { stepBeside } from "./stepBeside";

/**
 * Prepare to read how far bodies are from tipping over their contacts, at single seconds of one
 * phase.
 *
 * One reading asks whether the place at which weight and movement press lies over the area of the
 * contacts, and by how much. It costs one walk along the links, since the step beside it is that
 * of the next reading, and the same question for contacts that rest needs their area once.
 *
 * What a vessel holds counts by how full it is at the second. The mass that leaves it takes its own
 * movement along, so it gives no push here.
 *
 * Something without a mass, and a contact without a friction, are `missing`.
 */
export function prepareReserveReader(
  { staging, schedule, pieces, bodies, phase, contacts, applied, tolerance }: IProps,
): IAutoMovieStagingResult<IReserveReader> {
  const { gravity } = staging.staging;
  const unknown: AutoMovieKinematicsMassMovement.IContact | undefined = contacts.find(
    ({ at }) => at.normal && at.friction === null,
  );
  if (unknown)
    return refuseMass(MASS_READING, "missing", unknown.at.relation, "A coefficient of friction", `Relation ${unknown.at.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");
  const more: readonly (IAutoMovieStagedCurve | null | undefined)[] = [
    ...applied.flatMap(({ force, moment, at }) => [force, moment, at]),
    ...contacts.flatMap(({ moves, load, slides, passes }) => [moves?.place, moves?.attitude, load, ...(slides ?? []).map((
      { against },
    ) => against), passes?.along, passes?.least, passes?.most]),
  ];
  const parts: readonly IMovementPart[] = listMovementParts(
    staging,
    pieces,
    bodies,
    more.filter((curve) => !!curve),
    schedule.phases[phase]!.interval,
  );
  const testFeasible = prepareBoundedFeasibility();
  const resting: IBearingReader | null = contacts.every(
    ({ moves, load, slides, passes }) => !moves && !load && !slides?.length && !passes,
  )
    ? prepareBearingReader(contacts.map(({ at }) => at), gravity, tolerance, testFeasible)
    : null;
  let lastPlaced: {
    readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];
    readonly reader: IBearingReader;
  } | null = null;

  let part: IMovementPart = parts[0]!;
  const weighAt = (
    second: number,
  ): IAutoMovieStagingResult<readonly IMassPart[]> =>
    listMassParts(staging, bodies, (body) =>
      readBodyValues(staging, pieces, body, part, second),
    );
  // Whether something fills or empties. Everything else weighs the same at every second.
  const fills: boolean = Array.from(bodies).some((body) =>
    staging.bodies[body]!.rig.rig.links.some(({ contents }) => contents?.length),
  );
  const listed: IAutoMovieStagingResult<readonly IMassPart[]> = weighAt(
    part.start,
  );
  if (!listed.success) return listed;
  /** The last readings of this part, of which neighbouring steps share one. */
  let known: readonly ILooked[] = [];
  const look = (
    second: number,
    masses: readonly IMassPart[],
  ): IAutoMovieStagingResult<IMassReading> => {
    const before: ILooked | undefined = known.find(
      (one) => one.second === second && one.masses === masses,
    );
    if (before) return before.found;
    const found: IAutoMovieStagingResult<IMassReading> = readMassParts(
      masses,
      prepareBodyPlacing(MASS_READING, staging, pieces, part, second, true),
    );
    known = [...known.slice(-1), { second, masses, found }];
    return found;
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
    exact: boolean = true,
  ): IAutoMovieStagingResult<number> => {
    const holds = ({ start, end }: IAutoMovieMotionInterval): boolean =>
      side === "right"
        ? start <= second && second < end
        : start < second && second <= end;
    if (!holds(part)) {
      // Binary search sorted non-overlapping `parts` for the interval holding `(second, side)`.
      let low: number = 0;
      let high: number = parts.length - 1;
      let found: IMovementPart | undefined;
      while (low <= high) {
        const mid: number = (low + high) >> 1;
        const candidate: IMovementPart = parts[mid]!;
        if (holds(candidate)) {
          found = candidate;
          break;
        }
        if (side === "right" ? second < candidate.start : second <= candidate.start)
          high = mid - 1;
        else low = mid + 1;
      }
      part = (found ?? parts.at(side === "right" ? -1 : 0))!;
      known = [];
    }
    const now: IAutoMovieStagingResult<readonly IMassPart[]> = fills
      ? weighAt(second)
      : listed;
    if (!now.success) return now;
    const masses: readonly IMassPart[] = now.value;
    const step: IAutoMovieMotionInterval = stepBeside(part, second);
    const begin: IAutoMovieStagingResult<IMassReading> = look(step.start, masses);
    if (!begin.success) return begin;
    const finish: IAutoMovieStagingResult<IMassReading> = look(step.end, masses);
    if (!finish.success) return finish;
    const { centre, ...own } = readMassLoad(
      masses,
      gravity,
      begin.value,
      finish.value,
      step.end - step.start,
      second === step.end,
    );
    let { force, moment } = own;
    const from: AutoMovieCompilerSide = second < part.end ? "right" : "left";
    const vectorOf = (curve: IAutoMovieStagedCurve): Vector => {
      const values: Float64Array = new Float64Array(3);
      Cubic.readStagedCurve(curve, second, from, values);
      return { x: values[0]!, y: values[1]!, z: values[2]! };
    };
    for (const { force: push, moment: twist, at } of applied) {
      const pushes: Vector = vectorOf(push);
      force = V.subtract(force, pushes);
      if (at)
        moment =
          V.subtract(moment, V.cross(V.subtract(vectorOf(at), centre), pushes));
      if (twist) moment = V.subtract(moment, vectorOf(twist));
    }
    let bearing: IBearingReader;
    if (resting !== null) {
      bearing = resting;
    } else {
      const placed: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
        (contact) => placeContactAt(contact, part, second, from),
      );
      if (lastPlaced !== null && sameSupportContacts(lastPlaced.contacts, placed)) {
        bearing = lastPlaced.reader;
      } else {
        bearing = prepareBearingReader(placed, gravity, tolerance, testFeasible);
        lastPlaced = { contacts: placed, reader: bearing };
      }
    }
    return bearing.read({ force, moment }, centre, exact);
  };
  return { success: true, value: { parts, read } };
}

function sameVector(a: Vector | null, b: Vector | null): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
}

function sameVectors(
  a: readonly Vector[] | null,
  b: readonly Vector[] | null,
): boolean {
  if (a === b) return true;
  if (a === null || b === null || a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!sameVector(a[i]!, b[i]!)) return false;
  return true;
}

function sameSupportContacts(
  a: readonly AutoMovieKinematicsMassSupport.IContact[],
  b: readonly AutoMovieKinematicsMassSupport.IContact[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const ca = a[i]!;
    const cb = b[i]!;
    if (
      ca.relation !== cb.relation ||
      !Object.is(ca.friction, cb.friction) ||
      !Object.is(ca.most, cb.most) ||
      !Object.is(ca.pull, cb.pull) ||
      !Object.is(ca.share, cb.share) ||
      !Object.is(ca.force, cb.force) ||
      !sameVector(ca.normal, cb.normal) ||
      !sameVectors(ca.corners, cb.corners) ||
      !sameVectors(ca.habit, cb.habit)
    )
      return false;
    if ((ca.slides === undefined) !== (cb.slides === undefined)) return false;
    if (
      ca.slides !== undefined &&
      cb.slides !== undefined &&
      (!Object.is(ca.slides.friction, cb.slides.friction) ||
        !sameVector(ca.slides.against, cb.slides.against))
    )
      return false;
    if ((ca.passes === undefined) !== (cb.passes === undefined)) return false;
    if (
      ca.passes !== undefined &&
      cb.passes !== undefined &&
      (!Object.is(ca.passes.least, cb.passes.least) ||
        !Object.is(ca.passes.most, cb.passes.most) ||
        !sameVector(ca.passes.along, cb.passes.along))
    )
      return false;
  }
  return true;
}

/** What is asked, within one phase. */
interface IProps {
  readonly staging: IAutoMovieResolvedStaging;
  readonly schedule: IAutoMovieResolvedSchedule;

  /** The movement of the bodies and of what bears them. */
  readonly pieces: readonly IAutoMovieResolvedPieces[];

  /** Numbers of the bodies that are borne together. */
  readonly bodies: Int32Array;

  /** Number of the phase. */
  readonly phase: number;

  /** What bears them in it, at least one. */
  readonly contacts: readonly AutoMovieKinematicsMassMovement.IContact[];

  /** Forces and moments on the bodies from outside other than weight. */
  readonly applied: readonly AutoMovieKinematicsMassMovement.IApplied[];

  /** Greatest error of a reading, metres. */
  readonly tolerance: number;
}

/** The parts of the mass as they were read at a second. */
interface ILooked {
  readonly second: number;
  readonly masses: readonly IMassPart[];
  readonly found: IAutoMovieStagingResult<IMassReading>;
}
