import { AutoMovieArchetypeManoeuvre } from "../../core/AutoMovieArchetypeManoeuvre";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/**
 * An arc's angular rate, radians per second, refusing a window that does not
 * run forward.
 */
export function rateManoeuvre(
  archetype: string,
  arc: AutoMovieArchetypeManoeuvre.IArc,
): number {
  if (arc.end <= arc.start || arc.radius <= 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "end",
      value: arc.end,
      feasible: { kind: "range", minimum: arc.start, maximum: null, unit: "s" },
      reason: `an arc of radius ${arc.radius} m from ${arc.start} s to ${arc.end} s does not run forward`,
      fix: "give a positive radius and an end after the start",
    });
  return (
    (Math.abs(arc.sweep) * AutoMovieArchetypeUnits.DEGREE) /
    (arc.end - arc.start)
  );
}
