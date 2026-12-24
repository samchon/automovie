import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsMassProof } from "../../services/AutoMovieKinematicsMassProof";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { readContactAt } from "../mass-movement/readContactAt";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import type { IMovedBody } from "./IMovedBody";
import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { actingInfluence } from "./actingInfluence";
import { addWrench } from "./addWrench";
import { carriedBodies } from "./carriedBodies";
import { holdsAt } from "./holdsAt";
import { instantRange } from "./instantRange";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { openMeasure } from "./openMeasure";
import { weighBody } from "./weighBody";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The reserve of some bodies, with all that they carry, before they tip over their contacts.
 *
 * Over a time its least value is that of the proof for the phase. The greatest one is read
 * at the ends of each part alone, so an answer that needs it is one by samples.
 *
 * @param bounded Whether only a lower bound is asked, so that the greatest value decides nothing.
 * @param resolution Metres to which the reserve is found.
 */
export function sourceSupport(
  context: IMeasureContext,
  bodies: Int32Array,
  interval: IAutoMovieMotionInterval,
  bounded: boolean,
  resolution: number,
): IMeasureSource {
  const { motion, pieces, schedule, staging } = context;
  const { gravity } = staging.staging;
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });
  const groupAt = (second: number, side: AutoMovieCompilerSide): Int32Array =>
    Int32Array.from(
      [...carriedBodies(motion, (body) => staging.bodies[body]!.fixed, bodies, second, side)].sort(
        (a, b) => a - b,
      ),
    );
  const known: Map<number, Reserves> = new Map();
  /** The parts of one phase. Within it the same relations hold, so the bodies carry the same. */
  const prove = (phase: number): Reserves => {
    const before: Reserves | undefined = known.get(phase);
    if (before) return before;
    const { start, end }: IAutoMovieMotionInterval = schedule.phases[phase]!.interval;
    const found: Reserves = AutoMovieKinematicsMassProof.prove({
      staging,
      schedule,
      pieces,
      phase,
      applied: [],
      tolerance: resolution,
      bodies: groupAt(start + (end - start) / 2, "right"),
    });
    known.set(phase, found);
    return found;
  };

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const phase: number = schedule.phases.findIndex((one) =>
      holdsAt(one.interval, second, side),
    );
    if (phase < 0) return open("a phase of the schedule at this second");
    const group: Int32Array = groupAt(second, side);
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
    });
    if (influence !== null) return open(influence);
    const contacts = AutoMovieKinematicsContactReading.read({
      staging,
      schedule,
      pieces,
      bodies: group,
      phase,
      second,
    });
    if (!contacts.success) return openMeasure(contacts);

    const links: (body: number) => IMovedBody = moveBodies(
      motion,
      second,
      side,
    );
    const weighed: IWeighedBody[] = [];
    for (const body of group) {
      const one: IWeighedBody | string = weighBody(
        body,
        staging.bodies[body]!,
        links(body),
        gravity,
      );
      if (typeof one === "string") return open(one);
      weighed.push(one);
    }
    const { add, addScaled, scale, subtract } = AutoMovieGeometryVector3;
    const mass: number = weighed.reduce((sum, one) => sum + one.mass, 0);
    const centre: IAutoMovieVector3 = scale(
      weighed.reduce((sum, one) => addScaled(sum, one.centre, one.mass), NONE),
      1 / mass,
    );
    let whole: IWrench = { force: NONE, moment: NONE };
    for (const one of weighed)
      for (const wrench of one.wrenches)
      whole =
      addWrench(whole, wrench, 1, subtract(one.centre, centre));
    const support = AutoMovieKinematicsMassSupport.measure({
      mass,
      gravity,
      centre,
      turning: whole.moment,
      force: NONE,
      moment: NONE,
      tolerance: resolution,
      loads: false,
      acceleration: add(scale(whole.force, 1 / mass), gravity),
      contacts: contacts.value.map((one) =>
        readContactAt(one, { begin: second, end: second }, 0),
      ),
    });
    return support.success
      ? instantRange(support.value.reserve)
      : openMeasure(support);
  };

  const enclose = (
    start: number,
    end: number,
  ): IMeasureRange | IMeasureOpen => {
    const phase: number = schedule.phases.findIndex((one) =>
      holdsAt(one.interval, start, "right"),
    );
    if (phase < 0) return open("a phase of the schedule at this second");
    const influence: string | null = actingInfluence(
      context,
      groupAt(start, "right"),
      { start, end },
    );
    if (influence !== null) return open(influence);
    const parts: Reserves = prove(phase);
    if (!parts.success) return openMeasure(parts);
    const [first, last] = [read(start, "right"), read(end, "left")];
    if (first.type === "open") return first;
    if (last.type === "open") return last;
    const own: readonly AutoMovieKinematicsMassProof.IReserve[] = parts.value.filter(
      (part) => part.interval.start < end && part.interval.end > start,
    );
    const proven: boolean = bounded && own.every(({ by }) => by === "proof");
    return {
      type: "range",
      least: Math.min(
        first.least,
        last.least,
        ...own.map(({ reserve }) => reserve),
      ),
      most: Math.max(first.most, last.most),
      first: first.first,
      last: last.last,
      by: proven ? "proof" : "samples",
      bend: 0,
      state: null,
    };
  };
  const inside = (
    { interval: { start, end } }: IAutoMovieResolvedPhase,
  ): boolean => start < interval.end &&
    end > interval.start;
  const cuts = (): readonly number[] =>
    schedule.phases.flatMap((phase, number) => {
      if (!inside(phase)) return [];
      const parts: Reserves = prove(number);
      const own: readonly IAutoMovieMotionInterval[] = parts.success
        ? parts.value.map((part) => part.interval)
        : [];
      return [phase.interval, ...own].flatMap(({ start, end }) => [start, end]);
    });
  // One instant asks for no proof.
  return {
    unit: "m",
    cuts: interval.start < interval.end ? cuts() : [],
    enclose,
    read,
  };
}

type Reserves = IAutoMovieStagingResult<readonly AutoMovieKinematicsMassProof.IReserve[]>;
