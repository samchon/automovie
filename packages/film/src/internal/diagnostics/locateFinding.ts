import type { IFilmFinding } from "./IFilmFinding";
import { filmPath } from "./filmPath";

/** Place the finding of a shot at the entry, or at the path, that plays the shot. */
export function locateFinding(
  at: number | readonly (string | number)[],
  finding: IFilmFinding,
): IFilmFinding {
  const segments: (string | number)[] =
    [
      ...(typeof at === "number" ? ["entries", at] : at),
      "shot",
      ...finding.segments,
    ];
  return { ...finding, segments, path: filmPath(segments) };
}
