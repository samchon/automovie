import type {
  AutoMovieStagingFindingKind,
  IAutoMovieClipContact,
  IAutoMovieCompilerRegistry,
  IAutoMovieDirection,
} from "@automovie/interface";

import { CLIP_DIRECTIONS } from "./CLIP_DIRECTIONS";
import { clipFinding } from "./clipFinding";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** What is wrong with a touch of the map beside its names. */
export function admitClipContact(
  { id, point, support, stands, hold, scale, when }: IAutoMovieClipContact,
  segments: readonly (string | number)[],
  duration: number,
  time: number,
): readonly Finding[] {
  const findings: Finding[] = [];
  const add = (kind: Finding["kind"], path: readonly (string | number)[], value: Finding["value"], expected: string, reason: string, fix: string): void => {
    findings.push(clipFinding("error", { kind, segments: [...segments, ...path], value, expected, reason, fix }));
  };
  if (point.link === support.link)
    add("reference", ["support", "link"], support.link, "Another link, or the world", `${id} would touch the link that it is fixed to.`, "Name what bears it.");
  for (const direction of CLIP_DIRECTIONS) {
    const held: IAutoMovieDirection | undefined = hold?.[direction];
    if (held?.type !== "rested") continue;
    if (held.at) add("unsupported", ["hold", direction, "at"], null, "No moment", "The place of a recorded touch comes from all its seconds.", "Leave the moment out.");
    if (direction === "y" && stands)
      add("unsupported", ["hold", "y"], null, "A height that is held", `${id} stands on a support whose place is stated, so its height is stated as well.`, "Hold `y` at 0, or at the stated height.");
  }
  if (scale !== undefined && scale <= 0) add("range", ["scale"], scale, "A factor above 0", `The factor is ${scale}.`, "State a factor above 0.");
  if (when.type === "found") {
    for (const field of ["speed", "distance", "least", "gap"] as const)
      if (field === "speed" ? when.speed <= 0 : when[field] < 0)
        add("range", ["when", field], when[field], field === "speed" ? "A number above 0" : "A number of at least 0", `${field} is ${when[field]}.`, "State the threshold for a body of this size.");
    return findings;
  }
  when.spans.forEach(({ start, end }, index) => {
    if (start < (when.spans[index - 1]?.end ?? 0) || end - start < time || end > duration)
      add("range", ["when", "spans", index], [start, end], `Spans in order and apart, from 0 to ${duration} s, none shorter than ${time} s`, `Span ${index} goes from ${start} to ${end} s.`, "Correct its seconds.");
  });
  return findings;
}
