import type {
  IAutoMovieMark,
  IAutoMovieMarkRomOvershoot,
} from "@automovie/interface";

export function markRomOvershoot(
  entries: IAutoMovieMarkRomOvershoot.IEntries,
): IAutoMovieMark[] {
  const marks: IAutoMovieMark[] = [];
  for (const entry of entries) {
    if (entry.overshoot < 0)
      throw new Error(
        `markAutoMovieRomOvershoot: joint ${entry.path} has the overshoot ${entry.overshoot}, not zero or more degrees`,
      );
    if (entry.overshoot === 0) continue;
    marks.push({
      path: `${entry.path}/rom`,
      kind: "rom",
      label: "range overshoot",
      color: 0x556b2f,
      shape: { type: "points", points: [entry.at.x, entry.at.y, entry.at.z] },
      flagged: true,
      anchor: null,
    });
  }
  return marks;
}
