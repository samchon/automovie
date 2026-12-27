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
  const { staging, schedule, pieces, loose, events, opened, end } = props;
  const first: number = schedule.seconds[0]!;
  const last: number = schedule.seconds[1]!;
  let timed: IAutoMovieResolvedSchedule = schedule;
  let stop: number;
  if (first <= last) {
    if (end === undefined) stop = last;
    else if (first <= end && end <= last) stop = end;
    else {
      report({
        kind: "range",
        segments: ["end"],
        value: end,
        expected: `A second from ${first} to ${last}`,
        reason: `The motion shall end at ${end} s, outside the time of its staging.`,
        fix: "Name a second of the staging, or none.",
      });
      stop = end < first ? first : last;
    }
  } else {
    report({
      kind: "range",
      segments: ["end"],
      value: last,
      expected: `A second from ${first} on`,
      reason: `The staging ends at ${last} s and begins at ${first} s, so it has no length.`,
      fix: "Let the staging end behind its begin.",
    });
    stop = first;
    timed =
      { ...schedule, seconds: schedule.seconds.map((second, moment) => (moment === 1 ? first : second)) };
  }
  const { bodies } = staging;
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
    ...props,
    schedule: timed,
    end: stop,
    pieces: pieces.filter(({ body }, index) =>
      names(["pieces", index, "body"], body),
    ),
    loose: loose.filter(({ body }, index) =>
      names(["loose", index, "body"], body),
    ),
    ...(opened && { opened: opened.filter(({ body }, index) => names(["opened", index, "body"], body)) }),
    events: events.map((event, index) => {
      const known: Int32Array = event.bodies.filter((body, at) =>
        names(["events", index, "bodies", at], body),
      );
      return known.length === event.bodies.length
        ? event
        : { ...event, bodies: known };
    }),
  };
}

/** A request in which every number names something, with the second at which the motion ends. */
type IAdmitted = AutoMovieKinematicsMotionWriting.IProps & { readonly end: number };
