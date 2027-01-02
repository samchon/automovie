import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMovementPart } from "../least-work/IMovementPart";
import { findPieces } from "../pose-joining/findPieces";
import type { IBearingReader } from "./IBearingReader";
import type { IContactMotion } from "./IContactMotion";
import type { IMassLoad } from "./IMassLoad";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import type { IMovingContact } from "./IMovingContact";
import type { IReserveReader } from "./IReserveReader";
import { MASS_READING } from "./MASS_READING";
import { bearWeight } from "./bearWeight";
import { covers } from "./covers";
import { limitsOfLoad } from "./limitsOfLoad";
import { listMassParts } from "./listMassParts";
import { listMovementParts } from "./listMovementParts";
import { needsMassRates } from "./needsMassRates";
import { placeContactAt } from "./placeContactAt";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareContactMotions } from "./prepareContactMotions";
import { prepareLoadProof } from "./prepareLoadProof";
import { preparePhasePlacing } from "./preparePhasePlacing";
import { readBodyValues } from "./readBodyValues";
import { readMassCentre } from "./readMassCentre";
import { readMassLoad } from "./readMassLoad";
import { readMassParts } from "./readMassParts";
import { refuseMass } from "./refuseMass";
import { sameSupportContacts } from "./sameSupportContacts";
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
 * Links that stay fixed to each other throughout the phase are weighed as one, unless one comes off or the body holds a
 * vessel. The walk then ends at the link nearest to the root.
 *
 * Something without a mass, and a contact without a friction, are `missing`.
 */
export function prepareReserveReader(
  { staging, schedule, pieces, bodies, phase, contacts: given, applied, tolerance, shift = 0, moved = false, carriers, keepOpening }: IProps,
  indexPieces?: () => ReturnType<typeof findPieces.prepare>,
): IAutoMovieStagingResult<IReserveReader> {
  const { gravity } = staging.staging;
  const pull = AutoMovieGeometryVector3.length(gravity);
  const unknown: AutoMovieKinematicsMassMovement.IContact | undefined = given.find(
    ({ at }) => at.normal && at.friction === null,
  );
  if (unknown)
    return refuseMass(MASS_READING, "missing", unknown.at.relation, "A coefficient of friction", `Relation ${unknown.at.relation} states no friction, so a push across it cannot be judged.`, "State the friction of the relation, or the materials of both sites.");
  let unavailable = false;
  const contacts = given.map(prepareContactMotions(() => { unavailable = true; }));
  const original = contacts.some(({ moves, patches }) =>
    (patches?.motions ?? [moves]).some((motion: IContactMotion | null) => !!motion?.transport),
  );
  const more: readonly (IAutoMovieStagedCurve | null | undefined)[] = [
    ...applied.flatMap(({ force, moment, at }) => [force, moment, at]),
    ...contacts.flatMap((
      { moves, patches, load, slides, passes }: IMovingContact,
    ) => [
      ...(patches?.motions ?? [moves]).flatMap((motion) => [motion?.place, motion?.attitude]),
      load, ...(slides ?? []).map((
      { against },
    ) => against), passes?.along, passes?.least, passes?.most]),
  ];
  const lookup = indexPieces?.() ?? findPieces.prepare(pieces);
  const listedParts = listMovementParts(
    staging,
    pieces,
    carriers?.length ? Int32Array.from(new Set([...bodies, ...carriers])) : bodies,
    more.filter((curve) => !!curve),
    schedule.phases[phase]!.interval,
    contacts.flatMap(({ slides }) =>
      (slides ?? []).flatMap(({ interval }) => [interval.start, interval.end])),
    lookup.byBody,
  );
  // The fit supplies knots. Equal fitted values cannot establish rest of the original frame.
  const parts: readonly IMovementPart[] = original
    ? listedParts.map((one) => one.still ? { ...one, still: false, fitted: true as const } : one)
    : listedParts;
  let shared: ReturnType<typeof prepareBoundedSupportSolver> | undefined;
  const supportSolver = {
    get: () => {
      shared ??= prepareBoundedSupportSolver();
      return shared;
    },
  };
  const still: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.map(
    ({ at }) => at,
  );
  // Even on a fixed bearer the shared patch can shrink or disappear.
  const resting: IBearingReader | null = contacts.every(
    ({ moves, patches, load, slides, passes }: IMovingContact) =>
      !moves && !patches && !load && !slides?.length && !passes,
  )
    ? prepareBearingReader(still, gravity, tolerance, supportSolver)
    : null;
  let lastPlaced: {
    readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];
    readonly reader: IBearingReader;
  } | null = null;

  let part: IMovementPart = parts[0]!;
  // Build exact link mask per body in `bodies` without re-reading declared masses:
  // only links with declared mass, vessels, or acting as carriers for another body
  // need to be swept for mass reading.
  const linksByBody: Map<number, Int32Array | null> = new Map();
  const centresOnly = moved && parts.every((one) => !one.still);
  const prepared: ReturnType<typeof listMassParts> = listMassParts(
    staging,
    bodies,
    pieces,
    centresOnly,
    linksByBody,
    schedule.phases[phase]!.interval,
  );
  if (!prepared.success) return prepared;
  // Fixed parts keep their identity. A different vessel fill or a release
  // supplies a new list, so the sum never crosses that change of mass.
  let weighed: readonly IMassPart[] | undefined;
  let kilograms = 0;
  const totalOf = (masses: readonly IMassPart[]): number => {
    if (masses !== weighed) {
      kilograms = masses.reduce((sum, one) => sum + one.mass, 0);
      weighed = masses;
    }
    return kilograms;
  };
  let weigh: ReturnType<typeof prepared.value> = prepared.value(part.start);
  const weighAt = (
    second: number,
  ): IAutoMovieStagingResult<readonly IMassPart[]> =>
    weigh((body: number): ArrayLike<number> =>
      readBodyValues(staging, pieces, body, part, second, undefined, lookup),
    );
  const listed: IAutoMovieStagingResult<readonly IMassPart[]> = weighAt(
    part.start,
  );
  if (!listed.success) return listed;

  for (const one of pieces) {
    if (one.holder < 0) continue;
    const rel = staging.statements[one.holder];
    if (rel === undefined) continue;
    for (let f = 0; f < 2; ++f) {
      const frame = rel.frames[f];
      if (frame?.type === "fixed" && frame.body !== one.body)
        linksByBody.delete(frame.body);
    }
  }
  const knots: Set<number> = new Set();
  for (let i: number = 0; i < parts.length; ++i) {
    knots.add(parts[i]!.start);
    knots.add(parts[i]!.end);
  }
  const phaseInterval: IAutoMovieMotionInterval = schedule.phases[phase]!.interval;
  const phasePlacing = preparePhasePlacing(
    MASS_READING,
    staging,
    pieces,
    !centresOnly,
    linksByBody.size > 0 ? linksByBody : undefined,
    knots,
    undefined,
    lookup.byBody,
  );
  const sideFor = (second: number): AutoMovieCompilerSide =>
    second < part.end
      ? "right"
      : part.start < part.end || second > phaseInterval.start
        ? "left"
        : "right";

  // Alternating probes can revisit either of the two latest steps. Each
  // contributes at most two endpoints and one interior rate sample.
  let known: readonly ILooked[] = [];
  let previousStep: readonly ILooked[] = [];
  // A step needs at most three new readings. Retire only buffers absent
  // from both surviving steps, which can share either endpoint.
  const spare: IMassReading[] = [];
  const remember = (next: readonly ILooked[], reset = false): void => {
    for (const one of previousStep) {
      if (spare.length === 3) break;
      if (one.found.success && !known.includes(one) && !next.includes(one))
        spare.push(one.found.value);
    }
    if (reset) {
      for (const one of known)
        if (spare.length < 3 && one.found.success) spare.push(one.found.value);
    }
    previousStep = reset ? [] : known;
    known = next;
  };
  const look = (
    second: number,
    masses: readonly IMassPart[],
  ): ILooked => {
    const matches = (one: ILooked): boolean =>
      Object.is(one.second, second) && one.masses === masses;
    const before: ILooked | undefined = known.find(matches) ?? previousStep.find(matches);
    if (before) return before;
    const found: IAutoMovieStagingResult<IMassReading> = readMassParts(
      masses,
      phasePlacing(part, second, true, sideFor(second)),
      spare.pop(),
    );
    return { second, masses, found };
  };
  /** What is asked at a second and who bears it, or `null` where nothing has to be borne. */
  const askAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAsked | null> => {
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
        if (
          side === "right" ? second < candidate.start : second <= candidate.start
        )
          high = mid - 1;
        else low = mid + 1;
      }
      part = (found ?? parts.at(side === "right" ? -1 : 0))!;
      weigh = prepared.value(part.start);
      remember([], true);
    }
    const now: IAutoMovieStagingResult<readonly IMassPart[]> =
      part === parts[0] && second === part.start ? listed : weighAt(second);
    if (!now.success) return now;
    const masses: readonly IMassPart[] = now.value;
    if (moved && !part.still) return askMoved(second, masses);
    const step: IAutoMovieMotionInterval = stepBeside(part, second);
    const begin = look(step.start, masses);
    if (!begin.found.success) return begin.found;
    const finish = step.end === step.start ? begin : look(step.end, masses);
    if (!finish.found.success) return finish.found;
    // Dividing a displacement by the squared seconds can cost half of
    // binary64's precision. One extra sweep supplies every interior rate.
    const seconds: number = step.end - step.start;
    const middle: number = step.start + seconds / 2;
    let interior: Parameters<typeof readMassLoad>[6];
    const short = needsMassRates(seconds, begin.found.value.values, finish.found.value.values);
    if (short && step.start < middle && middle < step.end) {
      const inside = look(middle, masses);
      if (!inside.found.success) return inside.found;
      interior =
        { share: (middle - step.start) / seconds, rates: inside.found.value.rates };
      remember([begin, inside, finish]);
    } else remember(begin === finish ? [begin] : [begin, finish]);
    const { centre, mass, ...own } = readMassLoad(
      masses,
      gravity,
      begin.found.value,
      finish.found.value,
      seconds,
      second === step.end,
      interior,
      short,
      totalOf(masses),
    );
    const from: AutoMovieCompilerSide = second < part.end ? "right" : "left";
    return { success: true, value: {
      load: afterApplied(own, centre, second, from), centre,
      mass,
      ...(resting !== null
        ? { bearing: resting, bearers: still }
        : bearBy(placedAt(second, from))),
    } };
  };
  function afterApplied(
    load: IAsked["load"],
    centre: IAutoMovieVector3,
    second: number,
    from: AutoMovieCompilerSide,
  ): IAsked["load"] {
    if (applied.length === 0) return load;
    let { force, moment } = load;
    const vectorOf = (curve: IAutoMovieStagedCurve): IAutoMovieVector3 => {
      const values: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, from, values);
      return { x: values[0]!, y: values[1]!, z: values[2]! };
    };
    for (const { force: push, moment: twist, at } of applied) {
      const pushes: IAutoMovieVector3 = vectorOf(push);
      force = AutoMovieGeometryVector3.subtract(force, pushes);
      if (at)
        moment =
          AutoMovieGeometryVector3.subtract(moment, AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(vectorOf(at), centre), pushes));
      if (twist) moment = AutoMovieGeometryVector3.subtract(moment, vectorOf(twist));
    }
    return { ...load, force, moment };
  }
  const placedAt = (
    second: number,
    side: AutoMovieCompilerSide,
    missed?: AutoMovieKinematicsMassSupport.IContact[],
  ) =>
    contacts.map((contact) => placeContactAt(contact, second, side, missed && ((face) => {
      missed.push(face);
    }))).filter(
      (one) => one !== null,
    );
  /** The reader of contacts at their places of a second, the one before where they stand alike. */
  const bearBy = (
    placed: readonly AutoMovieKinematicsMassSupport.IContact[],
  ): Pick<IAsked, "bearing" | "bearers"> => {
    if (!placed.length)
      return {
        bearers: placed,
        bearing: {
          // Without a contact no load keeps a reserve.
          bears: () => false,
          read: () => ({ success: true, value: -Infinity, origin: "separated" }),
        },
      };
    if (
      lastPlaced === null ||
      !sameSupportContacts(lastPlaced.contacts, placed)
    )
      lastPlaced =
        { contacts: placed, reader: prepareBearingReader(placed, gravity, tolerance, supportSolver) };
    return { bearing: lastPlaced.reader, bearers: placed };
  };
  /**
   * What a thing that something else moves asks of its contacts: to bear its weight at the place where it is.
   *
   * No speed and no change of speed counts, so only its centre is read. Whoever moves something without weight
   * leaves nothing for its contacts to bear, and bears it too where nothing lies under it.
   */
  const askMoved = (
    second: number,
    masses: readonly IMassPart[],
  ): IAutoMovieStagingResult<IAsked | null> => {
    const found = readMassCentre(
      masses,
      phasePlacing(part, second, false, sideFor(second)),
      totalOf(masses),
    );
    if (!found.success) return found;
    const { centre, mass } = found.value;
    if (pull === 0) return { success: true, value: null };
    const from: AutoMovieCompilerSide = second < part.end ? "right" : "left";
    const up = AutoMovieGeometryVector3.scale(gravity, -1 / pull);
    const missed: AutoMovieKinematicsMassSupport.IContact[] = [];
    const borne = bearWeight(placedAt(second, from, missed), up);
    const faces = borne.length ? borne : bearWeight(missed, up);
    if (!faces.length) return { success: true, value: null };
    const weight = {
      force: AutoMovieGeometryVector3.scale(gravity, -mass),
      moment: { x: 0, y: 0, z: 0 },
    };
    return {
      success: true,
      value: {
        load: afterApplied(weight, centre, second, from),
        centre,
        mass,
        ...bearBy(faces),
        separated: !borne.length,
      },
    };
  };
  /**
   * Tell a miss as that of the whole weight.
   *
   * The curves of a movement may be wrong by the moment of the weight over `shift`. Beside a flight the contacts press
   * with little, so there the same moment moves the load by metres, and a load that has nothing more than that
   * moment about any of its contacts goes no way at all. The contacts then have nothing to bear.
   */
  const missOfWeight = (
    reserve: number,
    { load: { force, moment }, centre, bearers, mass }: IAsked,
  ): number => {
    const weight: number = mass * pull;
    const push: number = AutoMovieGeometryVector3.length(force);
    if (reserve > -Infinity) return push < weight ? reserve * (push / weight) : reserve;
    const arm: number = bearers.reduce((most, { corners }) =>
      corners.reduce((far, corner) => Math.max(far, AutoMovieGeometryVector3.distance(corner, centre)), most), 0);
    return arm > 0 && weight > 0 && AutoMovieGeometryVector3.length(moment) / weight + arm * (push / weight) <= shift
      ? 0
      : reserve;
  };
  // An infeasible reserve and its opponent describe the very same load.
  // Keep one placed question including its side. The distance and sign
  // answers can differ even when that question is unchanged.
  let previous: ISample | undefined;
  // A tied miss names the opening load after the closing sample. Keep
  // that witness for diagnostics alone, with the fixed bearing it used.
  let opening: ISample["asked"] | undefined;
  const question = (second: number, side: AutoMovieCompilerSide): ISample => {
    if (previous && Object.is(previous.second, second) && previous.side === side) return previous;
    if (opening && side === "right" && Object.is(second, phaseInterval.start)) opening = undefined;
    unavailable = false;
    let asked = askAt(second, side);
    if (unavailable && asked.success)
      asked = refuseMass(MASS_READING, "undecided", second, "A resolved contact frame and velocity",
        `The contact frame could not be read at ${second} s on the ${side}. Its support is unknown.`,
        "Supply the frame and its movement on this side of the boundary.");
    if (asked.success && asked.value) {
      const { centre, load: { force, moment, rounding }, mass } = asked.value;
      // A mass sum or its weight can overflow before a miss is expressed in metres.
      const weight = mass * pull;
      const ready = mass > 0 && weight >= 0 && !AutoMovieGeometryMath.overflowsBinary64(weight) &&
        covers(centre, 0) && covers(force, rounding?.force ?? 0) && covers(moment, rounding?.moment ?? 0);
      if (!ready)
        asked = refuseMass(MASS_READING, "range", second, "A positive mass and representable load bounds",
          `The load at ${second} s is outside the finite range of the support calculation.`,
          "Check the magnitudes of the forces, moments and rates acting on this group.");
    }
    previous = { second, side, asked };
    return previous;
  };
  function measure({ asked }: ISample, exact: boolean): ReturnType<IReserveReader["read"]> {
    if (!asked.success) return asked;
    if (asked.value === null) return { success: true, value: Infinity, origin: "unloaded" };
    const { load, centre, bearing, separated } = asked.value;
    const result = bearing.read(load, centre, exact);
    if (!result.success) return result;
    // The bearing face gives a distance to a missed edge, never
    // evidence of support in the absence of an intersection.
    if (separated && result.value >= 0) return { success: true, value: -Infinity, origin: "separated" };
    if (result.value < 0 && shift > 0) {
      const value = missOfWeight(result.value, asked.value);
      if (value !== result.value) return { success: true, value };
    }
    return result;
  }
  const within = prepareLoadProof({
    staging, pieces, bodies, contacts, applied, moved,
    margin: -shift,
    bearerOf: (placed) => (moved ? null : resting) ?? bearBy(placed).bearing,
  });
  return {
    success: true,
    value: {
      parts,
      ...(within && { within }),
      read: (second, side, exact = true) => {
        const sample = question(second, side);
        const key = exact ? "distance" : "sign";
        const result = sample[key] ?? measure(sample, exact);
        sample[key] = result;
        if (keepOpening && !exact && resting && part.still && side === "right" && Object.is(second, phaseInterval.start) &&
            result.success && result.value < 0 && sample.asked.success && sample.asked.value)
          opening = sample.asked;
        return result;
      },
      limits: (second, side, named) => {
        const asked = opening && side === "right" && Object.is(second, phaseInterval.start)
          ? opening
          : question(second, side).asked;
        return asked.success && asked.value !== null && !asked.value.separated
          ? limitsOfLoad(
              asked.value.load,
              asked.value.centre,
              asked.value.bearers,
              named,
              (relation) => staging.statements[relation]?.address,
            )
          : [];
      },
    },
  };
}

/** Only the latest question survives. Its two answer modes have different promises. */
interface ISample {
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly asked: IAutoMovieStagingResult<IAsked | null>;
  distance?: ReturnType<IReserveReader["read"]>;
  sign?: ReturnType<IReserveReader["read"]>;
}

/** A load at a second with the contacts that have to give it. */
interface IAsked {
  /** Only the outline of a missed bearing face remains. */
  readonly separated?: boolean;
  readonly load: IMassLoad;

  /** Kilograms of all that is borne. */
  readonly mass: number;

  /** The place about which the moment is told. */
  readonly centre: IAutoMovieVector3;
  readonly bearing: IBearingReader;
  readonly bearers: readonly AutoMovieKinematicsMassSupport.IContact[];
}

/** What is asked, within one phase. */
interface IProps {
  /** Reuse the opening witness during one uninterrupted check with no intervening observer. */
  readonly keepOpening?: boolean;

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

  /** Include the source cuts of a common mass even while its contact stays at rest. */
  readonly carriers?: readonly number[];

  /** Forces and moments on the bodies from outside other than weight. */
  readonly applied: readonly AutoMovieKinematicsMassMovement.IApplied[];

  /** Greatest error of a reading, metres. */
  readonly tolerance: number;

  /**
   * Metres by which the curves of the movement may shift the whole weight, as they were fitted. A miss is then told as
   * that of the whole weight. Absent, the curves count as exact, and a miss is that of the load itself.
   */
  readonly shift?: number;

  /**
   * Whether something that nobody states moves the bodies, instead of what bears them. It then
   * gives what speeds them up and what friction takes, and the contacts bear their weight less any
   * applied forces. Absent, all that they ask for comes from the contacts and from what is applied.
   */
  readonly moved?: boolean;
}

/** The parts of the mass as they were read at a second. */
interface ILooked {
  readonly second: number;
  readonly masses: readonly IMassPart[];
  readonly found: IAutoMovieStagingResult<IMassReading>;
}
