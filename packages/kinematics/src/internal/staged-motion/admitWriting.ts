import type { IAutoMovieResolvedSchedule } from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { pointsAt } from "./pointsAt";

/**
 * Name every number that the staging does not have, and an end outside of its time.
 *
 * What names nothing is left out. An end outside the time of the staging goes to the nearest
 * second of it, and one that is no number to its end.
 */
export function admitWriting(
  props: AutoMovieKinematicsMotionWriting.IProps,
  report: ReportFinding,
): IAdmitted {
  const { staging, schedule, pieces, masses, loose, events, end } = props;
  const first: number = schedule.seconds[0]!;
  let last: number = schedule.seconds[1]!;
  let timed: IAutoMovieResolvedSchedule = schedule;
  if ((first <= last) === false) {
    report({
      kind: "range",
      segments: ["end"],
      value: last,
      expected: `A second from ${first} on`,
      reason: `The staging ends at ${last} s and begins at ${first} s, so it has no length.`,
      fix: "Let the staging end behind its begin.",
    });
    last = first;
    timed =
      { ...schedule, seconds: schedule.seconds.map((second, moment) => (moment === 1 ? first : second)) };
  } else if (end !== undefined && (end >= first && end <= last) === false)
    report({
      kind: "range", segments: ["end"], value: end, expected: `A second from ${first} to ${last}`,
      reason: `The motion shall end at ${end} s, outside the time of its staging.`, fix: "Name a second of the staging, or none.",
    });
  const { bodies, statements } = staging;
  const names = (
    segments: readonly (string | number)[],
    body: number,
  ): boolean => {
    if (pointsAt(body, bodies.length)) return true;
    report({
      kind: "reference",
      segments,
      value: body,
      expected: `The number of one of ${bodies.length} bodies`,
      reason: `The staging has no body with the number ${body}.`,
      fix: "Name a body that the staging has.",
    });
    return false;
  };
  return {
    ...props, schedule: timed, end: end === undefined || Number.isNaN(end) ? last : Math.min(Math.max(end, first), last),
    pieces: pieces.filter(({ body }, index) => names(["pieces", index, "body"], body)),
    loose: loose.filter(({ body }, index) => names(["loose", index, "body"], body)),
    events: events.map((event, index) => {
      const known: Int32Array = event.bodies.filter((body, at) => names(["events", index, "bodies", at], body));
      return known.length === event.bodies.length ? event : { ...event, bodies: known };
    }),
    masses: masses.flatMap((mass, index) => {
      const known: Int32Array = mass.bodies.filter((body, at) => names(["masses", index, "bodies", at], body));
      const phased: boolean = pointsAt(mass.phase, schedule.phases.length);
      if (!phased)
        report({
          kind: "reference", segments: ["masses", index, "phase"], value: mass.phase, expected: `The number of one of ${schedule.phases.length} phases`,
          reason: `The schedule has no phase with the number ${mass.phase}.`, fix: "Name a phase of the schedule.",
        });
      const loads = mass.loads.filter(({ relation }, at) => {
        if (statements[relation]?.statement.type === "relation") return true;
        report({
          kind: "reference", segments: ["masses", index, "loads", at, "relation"], value: relation, expected: "The number of a relation of the staging",
          reason: `The statement with the number ${relation} is no relation, so it bears nothing.`, fix: "Name the relation that bears the load.",
        });
        return false;
      });
      return phased ? [{ ...mass, bodies: known, loads }] : [];
    }),
  };
}

/** A request in which every number names something, with the second at which the motion ends. */
type IAdmitted = AutoMovieKinematicsMotionWriting.IProps & { readonly end: number };
