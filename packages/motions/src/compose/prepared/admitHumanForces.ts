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
      if (!(force.from >= 0 && force.from <= force.to && force.to <= duration))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${name}.forces[${j}]`,
          value: { from: force.from, to: force.to },
          feasible: { kind: "range", minimum: 0, maximum: duration, unit: "s" },
          reason: `the force acts from ${force.from} s to ${force.to} s of a ${duration} s motion`,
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
