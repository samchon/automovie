import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { pointsAt } from "./pointsAt";

/** Name every number that the staging does not have, and an end outside of its time. */
export function checkWriting({ staging, schedule, pieces, masses, loose, events, end }: AutoMovieKinematicsMotionWriting.IProps, report: ReportFinding): void {
  const [first, last] = [schedule.seconds[0]!, schedule.seconds[1]!];
  if ((first <= last) === false)
    report({
      kind: "range", segments: ["end"], value: last, expected: `A second from ${first} on`,
      reason: `The staging ends at ${last} s and begins at ${first} s.`, fix: "Let the staging end behind its begin.",
    });
  else if (end !== undefined && (end >= first && end <= last) === false)
    report({
      kind: "range", segments: ["end"], value: end, expected: `A second from ${first} to ${last}`,
      reason: `The motion shall end at ${end} s, outside the time of its staging.`, fix: "Name a second of the staging, or none.",
    });
  const { bodies, statements } = staging;
  const names = (segments: readonly (string | number)[], body: number): void => {
    if (!pointsAt(body, bodies.length))
      report({
        kind: "reference", segments, value: body, expected: `The number of one of ${bodies.length} bodies`,
        reason: `The staging has no body with the number ${body}.`, fix: "Name a body that the staging has.",
      });
  };
  pieces.forEach(({ body }, index) => names(["pieces", index, "body"], body));
  loose.forEach(({ body }, index) => names(["loose", index, "body"], body));
  events.forEach((event, index) => event.bodies.forEach((body, at) => names(["events", index, "bodies", at], body)));
  masses.forEach((mass, index) => {
    mass.bodies.forEach((body, at) => names(["masses", index, "bodies", at], body));
    if (!pointsAt(mass.phase, schedule.phases.length))
      report({
        kind: "reference", segments: ["masses", index, "phase"], value: mass.phase, expected: `The number of one of ${schedule.phases.length} phases`,
        reason: `The schedule has no phase with the number ${mass.phase}.`, fix: "Name a phase of the schedule.",
      });
    mass.loads.forEach(({ relation }, at) => {
      if (statements[relation]?.statement.type !== "relation")
        report({
          kind: "reference", segments: ["masses", index, "loads", at, "relation"], value: relation, expected: "The number of a relation of the staging",
          reason: `The statement with the number ${relation} is no relation, so it bears nothing.`, fix: "Name the relation that bears the load.",
        });
    });
  });
}
