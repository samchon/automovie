import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/*
 * Several parts as one, in order: each list concatenated, so a later part's
 * tracks lie over an earlier one's, as ozz-animation's blending job layers
 * them (ozz-animation 744eb9d, `include/ozz/animation/runtime/blending_job.h`).
 *
 * Inputs are shared by name: parts that read one input name the same frame,
 * which is kept once, and one tool is wielded (`admitHumanParts` refuses two
 * frames under one name and two tools). The body ends on the last part's
 * `ends`.
 */
export function joinHumanParts(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanPreparedPart {
  const inputs: readonly IAutoMovieMotionHumanPreparedInput[] = parts.flatMap(
    (
      part: IAutoMovieMotionHumanPreparedPart,
    ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
  );
  const ends: IAutoMovieMotionHumanPreparedPart["ends"] = parts.reduce(
    (
      last: IAutoMovieMotionHumanPreparedPart["ends"],
      part: IAutoMovieMotionHumanPreparedPart,
    ): IAutoMovieMotionHumanPreparedPart["ends"] => part.ends ?? last,
    undefined,
  );
  const wields: IAutoMovieMotionHumanPreparedPart["wields"] = parts.reduce(
    (
      first: IAutoMovieMotionHumanPreparedPart["wields"],
      part: IAutoMovieMotionHumanPreparedPart,
    ): IAutoMovieMotionHumanPreparedPart["wields"] => first ?? part.wields,
    undefined,
  );
  return {
    tracks: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["tracks"] =>
        part.tracks,
    ),
    inputs: inputs.filter(
      (input: IAutoMovieMotionHumanPreparedInput, i: number): boolean =>
        inputs.findIndex(
          (first: IAutoMovieMotionHumanPreparedInput): boolean =>
            first.name === input.name,
        ) === i,
    ),
    events: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["events"] =>
        part.events,
    ),
    contacts: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["contacts"] =>
        part.contacts,
    ),
    claims: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["claims"] =>
        part.claims,
    ),
    defaults: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["defaults"] =>
        part.defaults,
    ),
    variations: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["variations"] =>
        part.variations,
    ),
    holds: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["holds"] =>
        part.holds,
    ),
    wears: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["wears"] =>
        part.wears,
    ),
    mounts: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["mounts"] =>
        part.mounts,
    ),
    drives: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["drives"] =>
        part.drives,
    ),
    launches: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["launches"] =>
        part.launches,
    ),
    cues: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["cues"] =>
        part.cues,
    ),
    weapons: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["weapons"] =>
        part.weapons,
    ),
    modifiers: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): readonly string[] =>
        part.modifiers ?? [],
    ),
    limits: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["limits"] =>
        part.limits,
    ),
    forces: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["forces"] =>
        part.forces,
    ),
    flights: parts.reduce(
      (sum: number, part: IAutoMovieMotionHumanPreparedPart): number =>
        sum + part.flights,
      0,
    ),
    ...(wields === undefined ? {} : { wields }),
    ...(ends === undefined ? {} : { ends }),
  };
}
