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
 * which is kept once; two different frames under one name are a caller's
 * fault and throw, since a track would read the wrong one. The body ends on
 * the last part's `ends`.
 */
export function joinHumanParts(
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanPreparedPart {
  const inputs: Map<string, IAutoMovieMotionHumanPreparedInput> = new Map();
  for (const part of parts)
    for (const input of part.inputs) {
      const kept: IAutoMovieMotionHumanPreparedInput | undefined = inputs.get(
        input.name,
      );
      if (kept === undefined) inputs.set(input.name, input);
      else if (JSON.stringify(kept) !== JSON.stringify(input))
        throw new Error(
          `joined parts name input "${input.name}" for two frames; fix: give each frame its own name`,
        );
    }
  const ends: IAutoMovieMotionHumanPreparedPart["ends"] = parts.reduce(
    (
      last: IAutoMovieMotionHumanPreparedPart["ends"],
      part: IAutoMovieMotionHumanPreparedPart,
    ): IAutoMovieMotionHumanPreparedPart["ends"] => part.ends ?? last,
    undefined,
  );
  return {
    tracks: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["tracks"] =>
        part.tracks,
    ),
    inputs: [...inputs.values()],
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
    limits: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["limits"] =>
        part.limits,
    ),
    forces: parts.flatMap(
      (part: IAutoMovieMotionHumanPreparedPart): IAutoMovieMotionHumanPreparedPart["forces"] =>
        part.forces,
    ),
    ...(ends === undefined ? {} : { ends }),
  };
}
