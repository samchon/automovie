import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassProof } from "../../services/AutoMovieKinematicsMassProof";
import { sameContent } from "../frame-reading/sameContent";
import type { IBearingGroup } from "./IBearingGroup";
import type { IFault } from "./IFault";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import { bearingGroups } from "./bearingGroups";
import { cellBorders } from "./cellBorders";
import { fillCells } from "./fillCells";
import { heldReads } from "./heldReads";
import { joinFaults } from "./joinFaults";
import type { keepAnswers } from "./keepAnswers";
import { limitOf } from "./limitOf";
import { movingBodies } from "./movingBodies";
import { pushedIntervals } from "./pushedIntervals";
import { statementMoments } from "./statementMoments";
import { wholeBody } from "./wholeBody";

/**
 * Test in every phase with a contact whether the bodies stay on what bears them.
 *
 * A reserve of 0 is the best that one corner can give, so it is asked for less the
 * tolerance, as everything else is. A phase in which nothing bears a body is a flight and
 * asks nothing. Unknown masses and frictions leave the balance untested with their reason, and
 * so does a push whose force is not given, for its seconds. What is missing has no end where no
 * force could hold the bodies at all.
 *
 * The first look ends where the balance is shown to hold, which is cheap for a quiet
 * movement. Only a part that fails is looked at again, to a tolerance, for its seconds and
 * its amount in each cell.
 *
 * All joints of the bodies shift their mass, so a fault opens all of them.
 *
 * @param keep Gives the answers of the last look that still stand.
 * @returns One answer for each group in each phase. Their order does not depend on the movement.
 */
export function readSupports(
  props: AutoMovieKinematicsBaseChecking.IProps,
  keep: ReturnType<typeof keepAnswers>,
): IAutoMovieStagingResult<readonly IFindings[]> {
  const { staging, reads, interval, last } = props;
  const held = AutoMovieKinematicsHolderReading.read({
    staging,
    schedule: props.schedule,
  });
  if (!held.success) return held;
  // What a simulation holds is no contact. Its force is given like that of an influence.
  const schedule: IAutoMovieResolvedSchedule = {
    ...props.schedule,
    phases: props.schedule.phases.map((one, phase: number) => {
      const loose: Int32Array = Int32Array.from(
        (props.loose ?? []).flatMap((other): number[] => (other.phase === phase
          ? [...other.relations]
          : [])),
      );
      return loose.length === 0
        ? one
        : {
            ...one,
            relations: one.relations.filter(
              (relation: number): boolean => !loose.includes(relation),
            ),
          };
    }),
  };
  const isLoose = (phase: number, body: number): boolean => (props.loose ?? []).some(
    (one): boolean => one.phase === phase && one.bodies.includes(body),
  );
  const answers: IFindings[] = [];
  for (
    const [phase, { interval: time, relations }] of
    schedule.phases.entries()
  )
    for (const group of bearingGroups(staging, held.value.flatMap((
      one,
    ): AutoMovieKinematicsHolderReading.IHeld[] =>
      one.phase !== phase || isLoose(phase, one.body) ? [] : [{ ...one, relations: one.relations.filter((
        relation: number,
      ): boolean => relations.includes(relation)) }]))) {
      const { bodies }: IBearingGroup = group;
      const own: readonly IUnknown[] = Array.from(
        bodies,
        (body: number): IUnknown => wholeBody(staging, body),
      );
      const met: readonly number[] = Array.from(relations)
        .map((relation: number): readonly number[] => staging.statements[relation]!.frames.slice(0, 2).flatMap(movingBodies))
        .filter((ones: readonly number[]): boolean => ones.some((
          body: number,
        ): boolean => bodies.includes(body)))
        .flat()
        .filter((body: number): boolean => !bodies.includes(body));
      const window: IAutoMovieMotionInterval = {
        start: Math.max(interval.start, time.start),
        end: Math.min(interval.end, time.end),
      };
      if (window.start > window.end) {
        answers.push({ violations: [], holds: [], untested: [] });
        continue;
      }
      const applied: readonly IApplied[] = appliedOn(
        props.forces,
        phase,
        bodies,
      );
      // The curves of a force are inputs like those of the bodies, so another force is another question.
      const pushed: boolean = last !== null &&
        !sameContent(applied, appliedOn(last.forces, phase, bodies));
      const kept: IFindings | null = pushed ? null : keep("supports", answers.length, {
        statement: -1, interval: time,
        reads: heldReads(props, [...own, ...met.map((body: number): IUnknown => wholeBody(staging, body))]),
        // A frame of a contact may stay where it was at another moment.
        anchors: Array.from(relations).flatMap((
          relation: number,
        ): IAutoMovieMotionInterval[] =>
          statementMoments(staging.statements[relation]!, reads.statements[relation]!).map((
            moment: number,
          ): IAutoMovieMotionInterval =>
            ({ start: schedule.seconds[moment]!, end: schedule.seconds[moment]! }))),
      });
      answers.push(
        kept ?? proveGroup({ ...props, schedule }, group, phase, own, window, applied),
      );
    }
  return { success: true, value: answers };
}
type IUnknown = IAutoMovieResolvedPart.IUnknown;
type IHold = AutoMovieKinematicsBaseChecking.IHold;
type IReserve = AutoMovieKinematicsMassProof.IReserve;

type IApplied = AutoMovieKinematicsMassMovement.IApplied;

/** Part of the tolerance to which a reserve is found. */
const RESOLUTION: number = 0.1;

/** The entries of the forces on some bodies in a phase. */
function forcesOn(
  forces: AutoMovieKinematicsBaseChecking.IProps["forces"],
  phase: number,
  bodies: Int32Array,
): readonly AutoMovieKinematicsBaseChecking.IForces[] {
  return (forces ?? []).filter(
    (one): boolean => one.phase === phase && one.bodies.some((
      body: number,
    ): boolean => bodies.includes(body)),
  );
}

/** The forces on bodies that are borne together, as far as they are given. */
function appliedOn(
  forces: AutoMovieKinematicsBaseChecking.IProps["forces"],
  phase: number,
  bodies: Int32Array,
): readonly IApplied[] {
  return forcesOn(forces, phase, bodies).flatMap(
    ({ applied }): readonly IApplied[] => applied,
  );
}

/**
 * Test the balance of bodies that are borne together, over a part of one phase.
 *
 * @param applied The forces from outside, as far as they are given.
 */
function proveGroup(
  props: AutoMovieKinematicsBaseChecking.IProps,
  { first, bodies }: IBearingGroup,
  phase: number,
  own: readonly IUnknown[],
  window: IAutoMovieMotionInterval,
  applied: readonly IApplied[],
): IFindings {
  const { staging, schedule, pieces } = props;
  const near: number = staging.staging.tolerance.distance;
  const violations: IFinding[] = [];
  const holds: IHold[] = [];
  const untested: AutoMovieKinematicsBaseChecking.IUntested[] = [];
  const { id, rig } = staging.bodies[first]!;
  const of: IAutoMovieStagingOpponent = limitOf(
    id,
    rig.links[0]!.id,
    "support",
    0,
    "m",
  );
  const contacts = AutoMovieKinematicsContactReading.read({
    staging,
    schedule,
    pieces,
    bodies,
    phase,
    slips: false,
  });
  if (contacts.success && contacts.value.length === 0)
    return { violations, holds, untested };
  const reserves = contacts.success
    ? AutoMovieKinematicsMassProof.prove({
        staging,
        schedule,
        pieces,
        bodies,
        phase,
        applied,
        tolerance: RESOLUTION * near,
        enough: -near,
      })
    : contacts;
  if (!reserves.success)
    return { violations, holds, untested: [{ of, interval: window, missing: reserves.errors[0]?.reason ?? "The balance has no answer." }] };
  // A part is named as soon as one second of it fails, so where the fault begins and ends is found in a second look.
  const parts: readonly IReserve[] = reserves.value.flatMap(
    (one: IReserve): readonly IReserve[] => {
      if (one.reserve >= -near) return [one];
      const again = AutoMovieKinematicsMassProof.prove({
        staging,
        schedule,
        pieces,
        bodies,
        phase,
        within: one.interval,
        applied,
        tolerance: near,
        border: -near,
        cuts: cellBorders(one.interval),
      });
      return again.success ? again.value : [one];
    },
  );
  const known: readonly number[] = forcesOn(props.forces, phase, bodies).flatMap(
    (one): number[] => [...one.bodies],
  );
  for (
    const { interval: asked, pushed } of
    divide(
      window,
      pushedIntervals(
        props,
        bodies.filter((body: number): boolean => !known.includes(body)),
      ),
    )
  ) {
    if (pushed) {
      untested.push({
        of,
        interval: asked,
        missing: "The force from outside that acts on the bodies is not given over time.",
      });
      continue;
    }
    const faults: IFault[] = [];
    for (const { interval: part, reserve, worst, by } of parts) {
      const seconds: IAutoMovieMotionInterval = {
        start: Math.max(part.start, asked.start),
        end: Math.min(part.end, asked.end),
      };
      if (
        seconds.start > seconds.end ||
        (seconds.start === seconds.end &&
        asked.start < asked.end)
      )
        continue;
      if (reserve >= -near) hold({ of, interval: seconds, by });
      else {
        const weight: number = -reserve / near;
        faults.push({
          interval: seconds,
          worst: Math.min(Math.max(worst, seconds.start), seconds.end),
          remains: { value: reserve, unit: "m" },
          weight,
          cells: fillCells(seconds, (): number => weight),
        });
      }
    }
    for (const fault of joinFaults(faults))
      violations.push({ of, statement: -1, bodies, ...fault, reads: own });
  }
  return { violations, holds, untested };

  /** Two parts that follow each other and are known alike are one. */
  function hold(one: IHold): void {
    const before: IHold | undefined = holds.at(-1);
    if (before?.by === one.by && before.interval.end === one.interval.start)
      holds[holds.length -
        1] =
        { ...before, interval: { start: before.interval.start, end: one.interval.end } };
    else holds.push(one);
  }
}

/** Divide a time into the parts in which something pushes and those in which nothing does. */
function divide(
  { start, end }: IAutoMovieMotionInterval,
  pushes: readonly IAutoMovieMotionInterval[],
): readonly { readonly interval: IAutoMovieMotionInterval; readonly pushed: boolean }[] {
  const pushedAt = (second: number): boolean => pushes.some(
    (one: IAutoMovieMotionInterval): boolean => one.start <= second && second <= one.end,
  );
  if (start === end)
    return [{ interval: { start, end }, pushed: pushedAt(start) }];
  const inside: readonly number[] = pushes.flatMap((one): number[] => [one.start, one.end]).filter(
    (second: number): boolean => second > start && second < end,
  );
  const cuts: readonly number[] = [...new Set([start, ...inside, end])].sort(
    (a: number, b: number): number => a - b,
  );
  return cuts.slice(1).map((next: number, index: number) => ({
    interval: { start: cuts[index]!, end: next },
    pushed: pushedAt((cuts[index]! + next) / 2),
  }));
}
