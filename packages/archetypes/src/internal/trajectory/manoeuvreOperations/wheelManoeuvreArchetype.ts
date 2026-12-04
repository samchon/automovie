import { AutoMovieArchetypeRefusal } from "../../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeManoeuvre } from "../../../core/AutoMovieArchetypeManoeuvre";

import { rate } from "./rate";
import { admitSpeed } from "./admitSpeed";
import { arcManoeuvreArchetype } from "./arcManoeuvreArchetype";

/** A wheel's files' samples, the pivot flank's first. */
export function wheelManoeuvreArchetype(
  archetype: string,
  wheel: AutoMovieArchetypeManoeuvre.IWheel,
  range: AutoMovieArchetypeManoeuvre.ISpeedRange,
  step: number,
): AutoMovieArchetypeTrajectory.ISample[][] {
  if (wheel.files < 1)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "files",
      value: wheel.files,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "" },
      reason: `a line of ${wheel.files} files does not wheel`,
      fix: "give a whole number of files",
    });
  const width: number = (wheel.files - 1) * wheel.spacing;
  const omega: number = rate(archetype, {
    ...wheel,
    radius: wheel.inner,
  });
  admitSpeed(archetype, "inner", wheel.inner, omega, range, width);
  return Array.from(
    { length: wheel.files },
    (_: unknown, file: number): AutoMovieArchetypeTrajectory.ISample[] =>
      arcManoeuvreArchetype(
        archetype,
        { ...wheel, radius: wheel.inner + file * wheel.spacing },
        range,
        step,
      ),
  );
}
