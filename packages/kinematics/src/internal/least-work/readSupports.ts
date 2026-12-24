import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPhase,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { AutoMovieKinematicsMassProof } from "../../services/AutoMovieKinematicsMassProof";
import type { IFault } from "./IFault";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { bearingGroups } from "./bearingGroups";
import { changedWindows } from "./changedWindows";
import { heldReads } from "./heldReads";
import { joinFaults } from "./joinFaults";
import { limitOf } from "./limitOf";
import { movingBodies } from "./movingBodies";
import { pushedIntervals } from "./pushedIntervals";
import { wholeBody } from "./wholeBody";

type IUnknown = IAutoMovieResolvedPart.IUnknown;
type IHold = AutoMovieKinematicsBaseChecking.IHold;
type IReserve = AutoMovieKinematicsMassProof.IReserve;

/** Part of the tolerance to which a reserve is found. */
const RESOLUTION: number = 0.1;

/**
 * Test in every phase with a contact whether the bodies stay on what bears them.
 *
 * A reserve of 0 is the best that one corner can give, so it is asked for less the
 * tolerance, as everything else is. A phase in which nothing bears a body is a flight and
 * asks nothing. Unknown masses, frictions and pushes leave the balance untested with their
 * reason. What is missing has no end where no force could hold the bodies at all.
 *
 * The first look ends where the balance is shown to hold, which is cheap for a quiet
 * movement. Only a part that fails is looked at again, to a tolerance, for its seconds and
 * its amount.
 *
 * All joints of the bodies shift their mass, so a fault opens all of them.
 */
export function readSupports(props: AutoMovieKinematicsBaseChecking.IProps): IAutoMovieStagingResult<IFindings> {
  const { staging, schedule, pieces, interval, changed } = props;
  const near: number = staging.staging.tolerance.distance;
  const held = AutoMovieKinematicsHolderReading.read({ staging, schedule });
  if (!held.success) return held;
  const violations: IFinding[] = [];
  const holds: IHold[] = [];
  const untested: AutoMovieKinematicsBaseChecking.IUntested[] = [];

  for (const [phase, { interval: time, relations }] of schedule.phases.entries())
    for (const { first, bodies } of bearingGroups(staging, held.value.filter((one): boolean => one.phase === phase))) {
      const own: readonly IUnknown[] = Array.from(bodies, (body: number): IUnknown => wholeBody(staging, body));
      const met: readonly number[] = Array.from(relations)
        .map((relation: number): readonly number[] => staging.statements[relation]!.frames.slice(0, 2).flatMap(movingBodies))
        .filter((ones: readonly number[]): boolean => ones.some((body: number): boolean => bodies.includes(body)))
        .flat()
        .filter((body: number): boolean => !bodies.includes(body));
      const windows: readonly IAutoMovieMotionInterval[] = changedWindows(interval, time, heldReads(props, [...own, ...met.map((body: number): IUnknown => wholeBody(staging, body))]), changed, []);
      if (windows.length === 0) continue;

      const { id, rig } = staging.bodies[first]!;
      const of: IAutoMovieStagingOpponent = limitOf(id, rig.links[0]!.id, "support", 0, "m");
      const contacts = AutoMovieKinematicsContactReading.read({ staging, schedule, pieces, bodies, phase });
      if (contacts.success && contacts.value.length === 0) continue;
      const pushes: readonly IAutoMovieMotionInterval[] = pushedIntervals(props, bodies);
      const reserves = contacts.success
        ? AutoMovieKinematicsMassProof.prove({ staging, schedule, pieces, bodies, phase, applied: [], tolerance: RESOLUTION * near, enough: -near })
        : contacts;
      if (!reserves.success) {
        const missing: string = reserves.errors[0]?.reason ?? "The balance has no answer.";
        for (const window of windows) untested.push({ of, interval: window, missing });
        continue;
      }
      // A part is named as soon as one second of it fails, so where the fault begins and ends is found in a second look.
      const parts: readonly IReserve[] = reserves.value.flatMap((one: IReserve): readonly IReserve[] => {
        if (one.reserve >= -near) return [one];
        const phases: readonly IAutoMovieResolvedPhase[] = schedule.phases.map((own, index: number): IAutoMovieResolvedPhase => (index === phase ? { ...own, interval: one.interval } : own));
        const again = AutoMovieKinematicsMassProof.prove({ staging, schedule: { ...schedule, phases }, pieces, bodies, phase, applied: [], tolerance: near, border: -near });
        return again.success ? again.value : [one];
      });
      for (const window of windows)
        for (const { interval: asked, pushed } of divide(window, pushes)) {
          if (pushed) {
            untested.push({ of, interval: asked, missing: "The force from outside that acts on the bodies is not given over time." });
            continue;
          }
          const faults: IFault[] = [];
          for (const { interval: part, reserve, worst, by } of parts) {
            const seconds: IAutoMovieMotionInterval = { start: Math.max(part.start, asked.start), end: Math.min(part.end, asked.end) };
            if (seconds.start > seconds.end || (seconds.start === seconds.end && asked.start < asked.end)) continue;
            if (reserve >= -near) hold({ of, interval: seconds, by });
            else faults.push({ interval: seconds, worst: Math.min(Math.max(worst, seconds.start), seconds.end), remains: { value: reserve, unit: "m" }, weight: -reserve / near });
          }
          for (const fault of joinFaults(faults)) violations.push({ of, statement: -1, bodies, ...fault, reads: own });
        }
    }
  return { success: true, value: { violations, holds, untested } };

  /** Two parts that follow each other and are known alike are one. */
  function hold(one: IHold): void {
    const before: IHold | undefined = holds.at(-1);
    if (before?.of === one.of && before.by === one.by && before.interval.end === one.interval.start)
      holds[holds.length - 1] = { ...before, interval: { start: before.interval.start, end: one.interval.end } };
    else holds.push(one);
  }
}

/** Divide a time into the parts in which something pushes and those in which nothing does. */
function divide(
  { start, end }: IAutoMovieMotionInterval,
  pushes: readonly IAutoMovieMotionInterval[],
): readonly { readonly interval: IAutoMovieMotionInterval; readonly pushed: boolean }[] {
  const pushedAt = (second: number): boolean => pushes.some((one: IAutoMovieMotionInterval): boolean => one.start <= second && second <= one.end);
  if (start === end) return [{ interval: { start, end }, pushed: pushedAt(start) }];
  const inside: readonly number[] = pushes.flatMap((one): number[] => [one.start, one.end]).filter((second: number): boolean => second > start && second < end);
  const cuts: readonly number[] = [...new Set([start, ...inside, end])].sort((a: number, b: number): number => a - b);
  return cuts.slice(1).map((next: number, index: number) => ({
    interval: { start: cuts[index]!, end: next }, pushed: pushedAt((cuts[index]! + next) / 2),
  }));
}
