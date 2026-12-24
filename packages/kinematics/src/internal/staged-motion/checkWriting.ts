import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { pointsAt } from "./pointsAt";

/**
 * Name what is asked and cannot be written yet, and every number of a body that the
 * staging does not have.
 *
 * @todo Write a motion that ends earlier, stored states of loose parts and curves that
 *   repeat. Until then a request with one of them is refused as a whole.
 */
export function checkWriting(props: AutoMovieKinematicsMotionWriting.IProps, report: ReportFinding): void {
  const refuse = (segments: readonly (string | number)[], what: string): void => report({
    kind: "unsupported", segments, value: null, expected: "Curves that pass once, over the whole time of the staging, of bodies of links and joints",
    reason: `${what} cannot be written yet.`, fix: "Leave it out, or wait for a version that has it.",
  });
  if (props.end !== undefined && props.end !== props.schedule.seconds[1]!) refuse(["end"], "A motion that ends before its staging");
  props.loose.forEach(({ body }, index) => refuse(["loose", index], `A loose part of the body ${props.staging.bodies[body]?.id ?? body}`));
  const { bodies } = props.staging;
  const names = (segments: readonly (string | number)[], body: number): void => {
    if (!pointsAt(body, bodies.length))
      report({
        kind: "reference", segments, value: body, expected: `The number of one of ${bodies.length} bodies`,
        reason: `The staging has no body with the number ${body}.`, fix: "Name a body that the staging has.",
      });
  };
  props.pieces.forEach(({ body }, index) => names(["pieces", index, "body"], body));
  props.events.forEach((event, index) => event.bodies.forEach((body, at) => names(["events", index, "bodies", at], body)));
  props.pieces.forEach(({ body, place, attitude, coordinates }, index) => {
    if ([place, attitude, ...coordinates].some((curve) => curve?.repeats))
      refuse(["pieces", index], `A curve of the body ${props.staging.bodies[body]?.id ?? body} that repeats`);
  });
}
