import type {
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Refuse a force whose window leaves the motion or that acts on the performer.
 */
export function admitHumanForces(
  name: string,
  part: IAutoMovieMotionHumanPreparedPart,
  subject: string,
  duration: number,
): void {
  part.forces.forEach(
    (force: IAutoMovieMotionHumanForceSustainedInput, j: number): void => {
      if (!(force.start >= 0 && force.start <= force.end && force.end <= duration))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.forces[${j}]`,
          value: { from: force.start, to: force.end },
          feasible: { kind: "range", minimum: 0, maximum: duration, unit: "s" },
          reason: `the force acts from ${force.start} s to ${force.end} s of a ${duration} s motion`,
          fix: "give the force a window within the motion, its end at or after its start",
        });
      if (force.subject === subject)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.forces[${j}].subject`,
          value: force.subject,
          reason: `the force acts on "${force.subject}", the performer exerting it`,
          fix: "name the partner the force acts on",
        });
    },
  );
}
