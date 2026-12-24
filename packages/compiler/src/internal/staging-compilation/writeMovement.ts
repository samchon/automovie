import type { IAutoMovieStagedLoose, IAutoMovieStagedMotion, IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMovieKinematicsMotionWriting } from "@automovie/kinematics";

import type { ILooseRun } from "./ILooseRun";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { locateFindings } from "./locateFindings";
import { stiffLoose } from "./stiffLoose";

/**
 * Write a movement as the motion that is played.
 *
 * A loose part has the states of its runs. One that nobody has run keeps its rest shape on its body.
 *
 * @param movement The movement, in which the roots and joints that moved by themselves are laid already.
 * @param props.part What its name has behind that of the staging, since one staging has several motions.
 * @param props.loose What moved by itself, in order of time.
 * @param props.end Second at which it ends. Absent, the end of the staging.
 */
export function writeMovement(
  { passes, staging, schedule }: Pick<ITimed, "passes" | "staging" | "schedule">,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  props: { readonly part: string; readonly loose: readonly Pick<ILooseRun, "loose">[]; readonly end?: number },
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
  const stored: Map<number, IAutoMovieStagedLoose[]> = new Map();
  for (const { body, parts } of props.loose.flatMap(({ loose }) => loose)) stored.set(body, [...(stored.get(body) ?? []), ...parts]);
  for (const { body, parts } of stiffLoose(staging, schedule)) {
    const known: readonly IAutoMovieStagedLoose[] = stored.get(body) ?? [];
    stored.set(body, [...known, ...parts.filter(({ part }) => !known.some((one) => one.part === part))]);
  }
  const loose: readonly AutoMovieKinematicsMotionWriting.ILoose[] = [...stored]
    .sort(([a], [b]) => a - b)
    .map(([body, parts]) => ({ body, parts: [...parts].sort((a, b) => a.part - b.part || a.interval.start - b.interval.start) }));
  return locateFindings(
    staging,
    staging.statements,
    passes.writeMotion(`${staging.staging.id}${props.part}`, {
      staging,
      schedule,
      pieces,
      masses,
      loose,
      // @todo The impacts of the runs, once a run tells the normal and the closing speed of each.
      events: [],
      ...(props.end === undefined ? {} : { end: props.end }),
    }),
  );
}
