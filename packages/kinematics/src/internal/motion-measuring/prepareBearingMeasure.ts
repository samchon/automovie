import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingReader } from "../mass-movement/IBearingReader";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import type { IPhaseContactReader } from "../mass-movement/IPhaseContactReader";
import { measureContactLoads } from "../mass-movement/measureContactLoads";
import { measureMassSupport } from "../mass-movement/measureMassSupport";
import { prepareBearingReader } from "../mass-movement/prepareBearingReader";
import { prepareBoundedFeasibility } from "../mass-movement/prepareBoundedFeasibility";
import { prepareContactInputs } from "../mass-movement/prepareContactInputs";
import { preparePhaseContacts } from "../mass-movement/preparePhaseContacts";
import { readContactWrench } from "../mass-movement/readContactWrench";
import { sameSupportContacts } from "../mass-movement/sameSupportContacts";
import { turnSupportQuestion } from "../mass-movement/turnSupportQuestion";
import { holdsAt } from "../staged-motion/holdsAt";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IBearing } from "./IBearing";
import type { IGroupLoad } from "./IGroupLoad";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMovedBody } from "./IMovedBody";
import type { IWeighedBody } from "./IWeighedBody";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";
import { actingInfluence } from "./actingInfluence";
import { carriedGroup } from "./carriedGroup";
import { listHolderCuts } from "./listHolderCuts";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { openMeasure } from "./openMeasure";
import { weighBody } from "./weighBody";
import { weighGroup } from "./weighGroup";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const SERVICE: string = "AutoMovieKinematicsLoadReading.read";

/** Rounding of a sum of a few products, matching `readContactWrench`. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Prepare a reusable bearing and reserve measurer scoped to one immutable `IMeasureContext`.
 *
 * Reuses prepared phase contact topology/kinematics per `(phase, group)`, single-point bounded
 * feasibility pattern, and resting/unchanged bearing readers across repeated sample queries.
 *
 * `bearing` and `reserve` read one second. `holdsReserve` and `boundForce` hold at every second of a span: they
 * bound the load from the curves over it and ask the contacts for all these loads at once.
 */
export function prepareBearingMeasure(
  context: IMeasureContext,
): IBearingMeasure {
  const existing = context.bearings?.get(context);
  if (existing) return existing;
  const { motion, pieces, schedule, staging, weigh: weighRig = prepareWeights() } = context;
  const { gravity } = staging.staging;
  const shared = prepareContactInputs({ staging, schedule, pieces });
  const phaseReaders: Map<string, IPhaseContactReader> = new Map();
  const nonSlipPhaseReaders: Map<string, IPhaseContactReader> = new Map();
  const wholePhases: Map<string, IPhaseContacts> = new Map();
  let solver: ReturnType<typeof prepareBoundedFeasibility> | undefined;
  const bounded = { get: () => (solver ??= prepareBoundedFeasibility()) };
  const search: ReturnType<typeof prepareBoundedFeasibility>["search"] = (...args) =>
    bounded.get().search(...args);
  let current: IInstant | undefined;

  // Joint effort and contact balance both need the very same link accelerations.
  // Everybody who asks for bodies that carry each other asks for one group, so its load and its answers are kept too.
  // Only this instant holds onto the links. Earlier readings keep their answers alone.
  function at(second: number, side: AutoMovieCompilerSide): IInstant {
    if (current && Object.is(current.second, second) && current.side === side) return current;
    const read = moveBodies(motion, second, side);
    const known: Map<number, IWeighedBody | string> = new Map();
    const weigh = (body: number): IWeighedBody | string => {
      let found: IWeighedBody | string | undefined = known.get(body);
      if (found === undefined) {
        found = weighBody(body, staging.bodies[body]!, read(body), gravity);
        known.set(body, found);
      }
      return found;
    };
    current = { second, side, read, weigh, samples: new Map(), bearings: new Map() };
    return current;
  }
  let lastBearing: {
    readonly contacts: readonly AutoMovieKinematicsMassSupport.IContact[];
    readonly resolution: number;
    readonly reader: IBearingReader;
  } | null = null;

  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });

  function findPhase(second: number, side: AutoMovieCompilerSide): number {
    const phases = schedule.phases;
    let low: number = 0;
    let high: number = phases.length - 1;
    while (low <= high) {
      const mid: number = (low + high) >> 1;
      const iv = phases[mid]!.interval;
      if (holdsAt(iv, second, side)) return mid;
      if (second < iv.start || (second === iv.start && side === "left"))
        high = mid - 1;
      else low = mid + 1;
    }
    return -1;
  }

  /** The load of some bodies with all that they carry. Whoever asks for the same group at this instant shares it. */
  function prepareSample(
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
  ): ISampleInput | IMeasureOpen {
    const group: Int32Array = carriedGroup(context, bodies, second, side);
    const { samples }: IInstant = at(second, side);
    const key: string = group.join();
    const known: ISampleInput | IMeasureOpen | undefined = samples.get(key);
    if (known) return known;
    const sample: ISampleInput | IMeasureOpen = sampleGroup(group, second, side);
    samples.set(key, sample);
    return sample;
  }

  function sampleGroup(
    group: Int32Array,
    second: number,
    side: AutoMovieCompilerSide,
  ): ISampleInput | IMeasureOpen {
    const phase: number = findPhase(second, side);
    if (phase < 0) return open("a phase of the schedule at this second");
    for (const body of group) {
      const absent: IMeasureOpen | null = missingBody(
        motion.bodies[body]!,
        second,
        side,
      );
      if (absent) return absent;
    }
    const influence: string | null = actingInfluence(context, group, {
      start: second,
      end: second,
    }, side);
    if (influence !== null) return open(influence);

    const contacts = readerOf(phase, group, `${phase}:${group.join(",")}`).readInstant(second, side);
    if (!contacts.success) return openMeasure(contacts);

    const load: IGroupLoad | string = weighGroup(group, at(second, side).weigh);
    if (typeof load === "string") return open(load);
    const { mass, centre, whole } = load;
    const { add, scale } = AutoMovieGeometryVector3;
    const acceleration: IAutoMovieVector3 = add(
      scale(whole.force, 1 / mass),
      gravity,
    );
    return {
      group,
      placed: contacts.value,
      mass,
      centre,
      whole,
      acceleration,
      reserves: new Map(),
    };
  }

  /**
   * Bound what some bodies with all that they carry load their contacts with over a span.
   *
   * Everything that names the load has to stay over the span: the phase, the bodies and what pushes them from
   * outside. Then every difference comes from the curves, and they bound it.
   *
   * @returns `null` where one of these changes or nothing bounds it.
   */
  function encloseLoad(
    bodies: Iterable<number>,
    start: number,
    end: number,
  ): IEnclosedLoad | null {
    const second: number = start + (end - start) / 2;
    if (second <= start || second >= end) return null;
    const phase: number = findPhase(second, "right");
    const interval = schedule.phases[phase]?.interval;
    if (!interval || start < interval.start || end > interval.end) return null;
    const group: Int32Array = carriedGroup(context, bodies, second, "right");
    for (const body of group)
      if (missingBody(motion.bodies[body]!, start, "right", end)) return null;
    if (actingInfluence(context, group, { start, end }, "right") !== null) return null;
    // Whoever asks cuts the time at these seconds. The turn of a lead comes back rounded from a part that begins there.
    const near: number = SPREAD_ROUNDING * Math.max(Math.abs(start), Math.abs(end));
    if (listHolderCuts(context, { start, end }).some((cut) => cut - start > near && end - cut > near)) return null;
    const read = moveBodies(motion, second, "right", { start, end });
    const load: IGroupLoad | string = weighGroup(group, (body) =>
      weighBody(body, staging.bodies[body]!, read(body), gravity));
    if (typeof load === "string" || load.spread.force === Infinity || load.spread.moment === Infinity)
      return null;
    return { ...load, group, phase };
  }

  /** The contacts of some bodies over a whole phase. */
  function contactsOver({ phase, group }: IEnclosedLoad): IPhaseContacts {
    const key: string = `${phase}:${group.join(",")}`;
    const known: IPhaseContacts | undefined = wholePhases.get(key);
    if (known) return known;
    const found = readerOf(phase, group, key).readAt();
    // A slip or an axle that nobody could read counts as friction at rest, which bounds nothing.
    const isResting: boolean = found.success && !found.warnings?.length && found.value.length > 0 &&
      found.value.every((one: IMovingContact) =>
        !one.moves && !one.patches && !one.load && !one.slides?.length && !one.passes &&
        (one.at.normal === null || one.at.friction !== null));
    const contacts: IPhaseContacts = {
      relations: found.success ? found.value.map(({ at: { relation } }) => relation) : null,
      resting: isResting ? found.value.map(({ at: contact }) => contact) : null,
    };
    wholePhases.set(key, contacts);
    return contacts;
  }

  function readerOf(phase: number, group: Int32Array, key: string): IPhaseContactReader {
    let reader: IPhaseContactReader | undefined = phaseReaders.get(key);
    if (reader === undefined) {
      reader = preparePhaseContacts({
        staging,
        schedule,
        pieces,
        bodies: group,
        phase,
        weigh: weighRig,
      }, context.prepareSolids, false, shared);
      phaseReaders.set(key, reader);
    }
    return reader;
  }

  /**
   * Prove that some bodies keep a reserve at every second of a span.
   *
   * @param margin The reserve, metres. Below 0 it is what may be missing.
   * @param resolution Metres to which a reserve is found.
   * @returns `false` where the bound does not tell, which is no proof of the opposite.
   */
  function holdsReserve(
    bodies: Iterable<number>,
    start: number,
    end: number,
    margin: number,
    resolution: number,
  ): boolean {
    const found: IEnclosedLoad | null = encloseLoad(bodies, start, end);
    if (!found) return false;
    const { resting } = contactsOver(found);
    return resting !== null &&
      bearerOf(resting, resolution).bears(found.whole, found.centre, found.spread, margin);
  }

  /**
   * Bound the size of the whole force on some bodies over a span, or answer `null` where nothing does.
   *
   * It follows from their movement alone, so the contacts can move.
   */
  function boundForce(
    bodies: Iterable<number>,
    start: number,
    end: number,
  ): IForceBound | null {
    const found: IEnclosedLoad | null = encloseLoad(bodies, start, end);
    if (!found) return null;
    const { relations } = contactsOver(found);
    return relations && {
      bodies: found.group,
      relations,
      most: AutoMovieGeometryVector3.length(found.whole.force) + found.spread.force,
    };
  }

  function supportOf(
    { placed, mass, centre, whole, acceleration }: ISampleInput,
    tolerance: number,
    loads: boolean,
  ): AutoMovieKinematicsMassSupport.IProps {
    return {
      mass,
      gravity,
      centre,
      turning: whole.moment,
      force: NONE,
      moment: NONE,
      tolerance,
      loads,
      acceleration,
      contacts: placed,
    };
  }

  /** Whether the support itself has to answer, because a friction is unknown or no force is left to bear. */
  function asksSupport({ placed, mass, whole, acceleration }: ISampleInput): boolean {
    const terms: number =
      mass *
      (AutoMovieGeometryVector3.length(acceleration) +
        AutoMovieGeometryVector3.length(gravity));
    return placed.length === 0 ||
      placed.some(({ normal, friction }) => normal && friction === null) ||
      AutoMovieGeometryVector3.length(whole.force) <= ROUNDING * terms;
  }

  /** Whether the contacts bear the motion is asked first, which takes no border of what they can bear. */
  function bearing(
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
    resolution: number,
  ): IBearing | IMeasureOpen {
    const sample: ISampleInput | IMeasureOpen = prepareSample(
      bodies,
      second,
      side,
    );
    if ("type" in sample) return sample;
    const { bearings }: IInstant = at(second, side);
    const key: string = `${sample.group.join()} ${Object.is(resolution, -0) ? "-0" : resolution}`;
    const known: IBearing | IMeasureOpen | undefined = bearings.get(key);
    if (known) return known;
    const found: IBearing | IMeasureOpen = bearGroup(sample, resolution);
    bearings.set(key, found);
    return found;
  }

  function bearGroup(sample: ISampleInput, resolution: number): IBearing | IMeasureOpen {
    const props: AutoMovieKinematicsMassSupport.IProps = supportOf(sample, resolution, true);
    const answer = (loads: IBearing["loads"]): IBearing => ({ bodies: sample.group, contacts: sample.placed, loads });
    if (asksSupport(sample)) {
      const support = measureMassSupport(props, search);
      return support.success ? answer(support.value.loads) : openMeasure(support);
    }
    const kept: IAutoMovieStagingResult<number> = readReserve(sample, resolution, false);
    if (!kept.success) return openMeasure(kept);
    if (kept.value < 0) return answer(null);
    const loads = measureContactLoads(turnSupportQuestion(props, readContactWrench(props)), SERVICE, kept.value);
    return loads.success ? answer(loads.value) : openMeasure(loads);
  }

  function reserve(
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
    resolution: number,
    exact: boolean,
  ): number | IMeasureOpen {
    const sample: ISampleInput | IMeasureOpen = prepareSample(
      bodies,
      second,
      side,
    );
    if ("type" in sample) return sample;
    if (asksSupport(sample)) {
      const support = measureMassSupport(supportOf(sample, resolution, false), search);
      return support.success ? support.value.reserve : openMeasure(support);
    }
    const found: IAutoMovieStagingResult<number> = readReserve(sample, resolution, exact);
    return found.success ? found.value : openMeasure(found);
  }

  function readReserve(
    { placed, centre, whole, reserves }: ISampleInput,
    resolution: number,
    exact: boolean,
  ): IAutoMovieStagingResult<number> {
    const key: string = `${exact} ${Object.is(resolution, -0) ? "-0" : resolution}`;
    let found: IAutoMovieStagingResult<number> | undefined = reserves.get(key);
    if (found === undefined) {
      found = bearerOf(placed, resolution).read(
        { force: whole.force, moment: whole.moment },
        centre,
        exact,
      );
      reserves.set(key, found);
    }
    return found;
  }

  /** The reader of the contacts asked last, as long as they stay the same. */
  function bearerOf(
    placed: readonly AutoMovieKinematicsMassSupport.IContact[],
    resolution: number,
  ): IBearingReader {
    if (
      lastBearing !== null &&
      Object.is(lastBearing.resolution, resolution) &&
      sameSupportContacts(lastBearing.contacts, placed)
    )
      return lastBearing.reader;
    const reader: IBearingReader = prepareBearingReader(placed, gravity, resolution, bounded);
    lastBearing = { contacts: placed, resolution, reader };
    return reader;
  }

  /** Effort consumes the contact at this instant, without a fitted trajectory or slip trace. */
  function contactsAt(
    phase: number,
    body: number,
    second: number,
    side?: AutoMovieCompilerSide,
  ): ReturnType<IPhaseContactReader["readInstant"]> {
    const key: string = `${phase}:${body}`;
    let reader: IPhaseContactReader | undefined = nonSlipPhaseReaders.get(key);
    if (reader === undefined) {
      reader = preparePhaseContacts({
        staging,
        schedule,
        pieces,
        bodies: Int32Array.of(body),
        phase,
        slips: false,
        weigh: weighRig,
      }, context.prepareSolids, false, shared);
      nonSlipPhaseReaders.set(key, reader);
    }
    return reader.readInstant(second, side);
  }

  const measure = { at, bearing, reserve, holdsReserve, boundForce, contactsAt };
  context.bearings?.set(context, measure);
  return measure;
}

interface ISampleInput extends Omit<IGroupLoad, "spread"> {
  readonly group: Int32Array;
  readonly placed: readonly AutoMovieKinematicsMassSupport.IContact[];
  readonly acceleration: IAutoMovieVector3;

  /** The reserves already read, by whether the distance was asked and by the resolution. */
  readonly reserves: Map<string, IAutoMovieStagingResult<number>>;
}

/** The same over a span of one phase. */
interface IEnclosedLoad extends IGroupLoad {
  readonly group: Int32Array;
  readonly phase: number;
}

/** What is known of the contacts of some bodies over a phase. */
interface IPhaseContacts {
  /** The relations that bear them, or `null` where the contacts could not be read. */
  readonly relations: readonly number[] | null;

  /** The contacts where all of them rest as they are, and else `null`. */
  readonly resting: readonly AutoMovieKinematicsMassSupport.IContact[] | null;
}

/** The greatest force on some bodies over a span. */
interface IForceBound {
  /** The bodies with all that they carry, rising. */
  readonly bodies: Int32Array;

  /** The relations that bear them together. */
  readonly relations: readonly number[];

  /** Newtons. */
  readonly most: number;
}

/** Motion and required forces of each body at one instant. */
interface IInstant {
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly read: (body: number) => IMovedBody;
  readonly weigh: (body: number) => IWeighedBody | string;

  /** What was asked of each group of bodies, by their numbers. */
  readonly samples: Map<string, ISampleInput | IMeasureOpen>;

  /** What its contacts give, by the group and the resolution. */
  readonly bearings: Map<string, IBearing | IMeasureOpen>;
}

interface IBearingMeasure {
  readonly at: (second: number, side: AutoMovieCompilerSide) => IInstant;
  readonly bearing: (
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
    resolution: number,
  ) => IBearing | IMeasureOpen;
  readonly reserve: (
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
    resolution: number,
    exact: boolean,
  ) => number | IMeasureOpen;
  readonly holdsReserve: (
    bodies: Iterable<number>,
    start: number,
    end: number,
    margin: number,
    resolution: number,
  ) => boolean;
  readonly boundForce: (
    bodies: Iterable<number>,
    start: number,
    end: number,
  ) => IForceBound | null;
  readonly contactsAt: (
    phase: number,
    body: number,
    second: number,
    side?: AutoMovieCompilerSide,
  ) => ReturnType<IPhaseContactReader["readInstant"]>;
}
