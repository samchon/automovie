import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { readContactAt } from "../mass-movement/readContactAt";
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

/**
 * Compare the played movement of some bodies, with all that they carry, with what their contacts
 * can bear at one second.
 *
 * @param resolution Metres to which the reserve is found.
 * @param loads Whether the force of each contact is asked.
 */
export function measureBearing(
  context: IMeasureContext,
  bodies: Iterable<number>,
  second: number,
  side: AutoMovieCompilerSide,
  resolution: number,
  loads: boolean,
): IBearing | IMeasureOpen {
  const { motion, pieces, schedule, staging } = context;
  const { gravity } = staging.staging;
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });
  const phases = schedule.phases;
  let phase: number = -1;
  let low: number = 0;
  let high: number = phases.length - 1;
  while (low <= high) {
    const mid: number = (low + high) >> 1;
    const iv = phases[mid]!.interval;
    if (holdsAt(iv, second, side)) {
      phase = mid;
      break;
    }
    if (second < iv.start || (second === iv.start && side === "left"))
      high = mid - 1;
    else low = mid + 1;
  }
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

  const links: (body: number) => IMovedBody = moveBodies(motion, second, side);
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
      whole = addWrench(whole, wrench, 1, subtract(one.centre, centre));
  const placed: readonly AutoMovieKinematicsMassSupport.IContact[] = contacts.value.map(
    (one) => readContactAt(one, { begin: second, end: second }, 0),
  );
  const support = AutoMovieKinematicsMassSupport.measure({
    mass,
    gravity,
    centre,
    turning: whole.moment,
    force: NONE,
    moment: NONE,
    tolerance: resolution,
    loads,
    acceleration: add(scale(whole.force, 1 / mass), gravity),
    contacts: placed,
  });
  return support.success
    ? { bodies: group, contacts: placed, support: support.value }
    : openMeasure(support);
}
