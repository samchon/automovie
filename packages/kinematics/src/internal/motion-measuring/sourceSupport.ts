import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { listMovementKnots } from "../mass-movement/listMovementKnots";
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
import { seenSeconds } from "./seenSeconds";
import { weighBody } from "./weighBody";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * The reserve of some bodies, with all that they carry, before they tip over their contacts.
 *
 * Over a time it is read at every step of the pictures, so its answer is one by samples.
 *
 * @param resolution Metres to which the reserve is found.
 */
export function sourceSupport(
  context: IMeasureContext,
  bodies: Int32Array,
  interval: IAutoMovieMotionInterval,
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
  const measure = (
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

  // A span that is halved asks for the seconds of its halves again.
  const known: Record<AutoMovieCompilerSide, Map<number, IMeasureRange | IMeasureOpen>> = {
    left: new Map(),
    right: new Map(),
  };
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const before: IMeasureRange | IMeasureOpen | undefined = known[side].get(
      second,
    );
    if (before) return before;
    const found: IMeasureRange | IMeasureOpen = measure(second, side);
    known[side].set(second, found);
    return found;
  };

  const enclose = (
    start: number,
    end: number,
  ): IMeasureRange | IMeasureOpen => {
    const influence: string | null = actingInfluence(
      context,
      groupAt(start, "right"),
      { start, end },
    );
    if (influence !== null) return open(influence);
    const values: number[] = [];
    for (const second of seenSeconds({ start, end }, [])) {
      const one: IMeasureRange | IMeasureOpen = read(
        second,
        second < end ? "right" : "left",
      );
      if (one.type === "open") return one;
      values.push(one.first);
    }
    return {
      type: "range",
      least: values.reduce((a, b) => Math.min(a, b)),
      most: values.reduce((a, b) => Math.max(a, b)),
      first: values[0]!,
      last: values.at(-1)!,
      by: "samples",
      bend: 0,
      state: null,
    };
  };
  const inside = (
    { interval: { start, end } }: IAutoMovieResolvedPhase,
  ): boolean => start < interval.end &&
    end > interval.start;
  const cuts = (): readonly number[] =>
    schedule.phases.filter(inside).flatMap(({ interval: phase }) =>
      listMovementKnots(
        staging,
        pieces,
        groupAt(phase.start + (phase.end - phase.start) / 2, "right"),
        [],
        phase,
      ),
    );
  return {
    unit: "m",
    cuts: interval.start < interval.end ? cuts() : [],
    enclose,
    read,
  };
}
