import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingReader } from "../mass-movement/IBearingReader";
import type { IPhaseContactReader } from "../mass-movement/IPhaseContactReader";
import { measureContactLoads } from "../mass-movement/measureContactLoads";
import { measureMassSupport } from "../mass-movement/measureMassSupport";
import { prepareBearingReader } from "../mass-movement/prepareBearingReader";
import { prepareBoundedFeasibility } from "../mass-movement/prepareBoundedFeasibility";
import { preparePhaseContacts } from "../mass-movement/preparePhaseContacts";
import { readContactWrench } from "../mass-movement/readContactWrench";
import { sameSupportContacts } from "../mass-movement/sameSupportContacts";
import { turnSupportQuestion } from "../mass-movement/turnSupportQuestion";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMovedBody } from "./IMovedBody";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { actingInfluence } from "./actingInfluence";
import { addWrench } from "./addWrench";
import { carriedGroup } from "./carriedGroup";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { openMeasure } from "./openMeasure";
import { weighBody } from "./weighBody";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const SERVICE: string = "AutoMovieKinematicsLoadReading.read";

/** Rounding of a sum of a few products, matching `readContactWrench`. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Prepare a reusable bearing and reserve measurer scoped to one immutable `IMeasureContext`.
 *
 * Reuses prepared phase contact topology/kinematics per `(phase, group)`, single-point bounded
 * feasibility pattern, and resting/unchanged bearing readers across repeated sample queries.
 */
export function prepareBearingMeasure(
  context: IMeasureContext,
): IBearingMeasure {
  const { motion, pieces, schedule, staging } = context;
  const { gravity } = staging.staging;
  const phaseReaders: Map<string, IPhaseContactReader> = new Map();
  const nonSlipPhaseReaders: Map<string, IPhaseContactReader> = new Map();
  let solver: ReturnType<typeof prepareBoundedFeasibility> | undefined;
  const bounded = { get: () => (solver ??= prepareBoundedFeasibility()) };
  const search: ReturnType<typeof prepareBoundedFeasibility>["search"] = (...args) =>
    bounded.get().search(...args);
  let current: IInstant | undefined;

  // Joint effort and contact balance both need the very same link accelerations.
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
    current = { second, side, read, weigh };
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

  function prepareSample(
    bodies: Iterable<number>,
    second: number,
    side: AutoMovieCompilerSide,
  ): ISampleInput | IMeasureOpen {
    const phase: number = findPhase(second, side);
    if (phase < 0) return open("a phase of the schedule at this second");
    const group: Int32Array = carriedGroup(context, bodies, second, side);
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

    const readerKey: string = `${phase}:${group.join(",")}`;
    let reader: IPhaseContactReader | undefined = phaseReaders.get(readerKey);
    if (reader === undefined) {
      reader = preparePhaseContacts({
        staging,
        schedule,
        pieces,
        bodies: group,
        phase,
      }, context.prepareSolids);
      phaseReaders.set(readerKey, reader);
    }
    const contacts = reader.readInstant(second, side);
    if (!contacts.success) return openMeasure(contacts);

    const { weigh } = at(second, side);
    const weighed: IWeighedBody[] = [];
    for (const body of group) {
      const one: IWeighedBody | string = weigh(body);
      if (typeof one === "string") return open(one);
      weighed.push(one);
    }
    const { add, addScaled, scale, subtract } = AutoMovieGeometryVector3;
    const mass: number = weighed.reduce((sum, one) => sum + one.mass, 0);
    if (!(mass > 0)) return open("The supported group has no positive mass to weigh.");
    const centre: IAutoMovieVector3 = scale(
      weighed.reduce((sum, one) => addScaled(sum, one.centre, one.mass), NONE),
      1 / mass,
    );
    let whole: IWrench = { force: NONE, moment: NONE };
    for (const one of weighed) {
      const offset: IAutoMovieVector3 = subtract(one.centre, centre);
      for (let link: number = 0; link < one.wrenches.length; ++link)
        if (!one.attached || one.attached[link])
          whole = addWrench(whole, one.wrenches[link]!, 1, offset);
    }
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
    { placed, centre, whole }: ISampleInput,
    resolution: number,
    exact: boolean,
  ): IAutoMovieStagingResult<number> {
    let reader: IBearingReader;
    if (
      lastBearing !== null &&
      Object.is(lastBearing.resolution, resolution) &&
      sameSupportContacts(lastBearing.contacts, placed)
    ) {
      reader = lastBearing.reader;
    } else {
      reader = prepareBearingReader(placed, gravity, resolution, bounded);
      lastBearing = { contacts: placed, resolution, reader };
    }
    return reader.read(
      { force: whole.force, moment: whole.moment },
      centre,
      exact,
    );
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
      }, context.prepareSolids);
      nonSlipPhaseReaders.set(key, reader);
    }
    return reader.readInstant(second, side);
  }

  return { at, bearing, reserve, contactsAt };
}

interface ISampleInput {
  readonly group: Int32Array;
  readonly placed: readonly AutoMovieKinematicsMassSupport.IContact[];
  readonly mass: number;
  readonly centre: IAutoMovieVector3;
  readonly whole: IWrench;
  readonly acceleration: IAutoMovieVector3;
}

/** Motion and required forces of each body at one instant. */
interface IInstant {
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
  readonly read: (body: number) => IMovedBody;
  readonly weigh: (body: number) => IWeighedBody | string;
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
  readonly contactsAt: (
    phase: number,
    body: number,
    second: number,
    side?: AutoMovieCompilerSide,
  ) => ReturnType<IPhaseContactReader["readInstant"]>;
}
