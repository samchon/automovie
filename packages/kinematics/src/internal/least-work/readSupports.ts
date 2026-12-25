import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { sameContent } from "../frame-reading/sameContent";
import type { IReserveReader } from "../mass-movement/IReserveReader";
import { prepareReserveReader } from "../mass-movement/prepareReserveReader";
import type { IBearingGroup } from "./IBearingGroup";
import type { IFindings } from "./IFindings";
import type { IMovementPart } from "./IMovementPart";
import type { IRequirement } from "./IRequirement";
import type { ISampled } from "./ISampled";
import { bearingGroups } from "./bearingGroups";
import { heldReads } from "./heldReads";
import type { keepAnswers } from "./keepAnswers";
import { limitOf } from "./limitOf";
import { movingBodies } from "./movingBodies";
import { pushedIntervals } from "./pushedIntervals";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { statementMoments } from "./statementMoments";
import { tellFaults } from "./tellFaults";
import { weighRows } from "./weighRows";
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
 * It is read like every other statement, at the knots, in the middle between two and at the steps of
 * the pictures, and at both ends alone while nothing moves.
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
        kept ?? testGroup({ ...props, schedule }, group, phase, own, window, applied),
      );
    }
  return { success: true, value: answers };
}
type IUnknown = IAutoMovieResolvedPart.IUnknown;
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
function testGroup(
  props: AutoMovieKinematicsBaseChecking.IProps,
  { first, bodies }: IBearingGroup,
  phase: number,
  own: readonly IUnknown[],
  window: IAutoMovieMotionInterval,
  applied: readonly IApplied[],
): IFindings {
  const { staging, schedule, pieces } = props;
  const near: number = staging.staging.tolerance.distance;
  const { id, rig } = staging.bodies[first]!;
  const asked: Pick<IRequirement, "of" | "statement" | "bodies" | "reads"> = {
    of: limitOf(id, rig.links[0]!.id, "support", 0, "m"),
    statement: -1,
    bodies: [...bodies],
    reads: own,
  };
  const contacts = AutoMovieKinematicsContactReading.read({
    staging,
    schedule,
    pieces,
    bodies,
    phase,
  });
  if (contacts.success && contacts.value.length === 0)
    return { violations: [], holds: [], untested: [] };
  // Contacts that are only assumed tell nothing of the balance.
  const reader: IAutoMovieStagingResult<IReserveReader, unknown> = contacts.success
    ? prepareReserveReader({
        staging,
        schedule,
        pieces,
        bodies,
        phase,
        contacts: contacts.value,
        applied,
        tolerance: RESOLUTION * near,
      })
    : contacts;
  if (!reader.success)
    return tellFaults(asked, window, {
      faults: [],
      missing: reader.errors[0]?.reason ?? "The balance has no answer.",
    });
  const { parts, read }: IReserveReader = reader.value;
  const known: readonly number[] = forcesOn(props.forces, phase, bodies).flatMap(
    (one): number[] => [...one.bodies],
  );
  const pushes: readonly IAutoMovieMotionInterval[] = pushedIntervals(
    props,
    bodies.filter((body: number): boolean => !known.includes(body)),
  );
  const found: readonly IFindings[] = divide(window, pushes).map(
    ({ interval, pushed }): IFindings =>
      tellFaults(
        asked,
        interval,
        pushed
          ? {
              faults: [],
              missing: "The force from outside that acts on the bodies is not given over time.",
            }
          : searchFaults({
              parts: partsWithin(parts, interval),
              side: "right",
              read: (second, side): ISampled | string => {
                const reserve: IAutoMovieStagingResult<number> = read(
                  second,
                  side,
                  false,
                );
                return reserve.success
                  ? weighRows(second, [
                      sizeRow("", "m", reserve.value, [0, Infinity], near),
                    ])
                  : (reserve.errors[0]?.reason ?? "The balance has no answer.");
              },
            }),
      ),
  );
  return {
    violations: found.flatMap((one) => one.violations),
    holds: found.flatMap((one) => one.holds),
    untested: found.flatMap((one) => one.untested),
  };
}

/** Take the parts that lie in a time, cut at its ends. One second alone is a part without a length. */
function partsWithin(
  parts: readonly IMovementPart[],
  { start, end }: IAutoMovieMotionInterval,
): readonly IMovementPart[] {
  if (start === end) return [{ start, end, still: true }];
  return parts
    .filter((one) => one.start < end && one.end > start)
    .map((one) => ({
      start: Math.max(one.start, start),
      end: Math.min(one.end, end),
      still: one.still,
    }));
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
