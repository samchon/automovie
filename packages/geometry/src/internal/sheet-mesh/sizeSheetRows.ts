import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { ISheetForm } from "./ISheetForm";
import type { ISheetLevels } from "./ISheetLevels";
import { chordAt } from "./chordAt";

/**
 * Fit both diagonals between successive rows of a convex panel. Between
 * corners each end of a row moves linearly. If either end travels at most
 * g horizontally over height h, n steps give squared diagonal at most
 * (pitch + g/n)^2 + (h/n)^2. Solve for n with a limit of twice pitch squared.
 */
export function sizeSheetRows(
  { outline }: ISheetForm,
  pitch: number,
  levels: ISheetLevels,
): ISheetLevels | null {
  const xs: number[] = outline.map(({ x }) => x);
  const width: number = Math.max(...xs) - Math.min(...xs);
  const columns: number = Math.max(1, Math.ceil(width / pitch)) + levels.x.length;
  const marks: number[] = [...new Set([
    ...outline.map(({ z }: IAutoMovieVector3) => z),
    ...levels.z,
  ])].sort((a, b) => a - b);
  const z: number[] = [];
  let rows: number = 0;
  let previous = chordAt(outline, marks[0]!);
  for (let i = 1; i < marks.length; ++i) {
    const from: number = marks[i - 1]!;
    const to: number = marks[i]!;
    const next = chordAt(outline, to);
    const drift: number = Math.max(
      Math.abs(next[0] - previous[0]),
      Math.abs(next[1] - previous[1]),
    );
    const count: number = Math.max(1, Math.ceil(
      (drift + hypotBinary64(to - from, drift, drift)) / pitch,
    ));
    rows += count;
    // The grid builds a flat array of six indices per rectangular cell.
    if (6 * columns * rows > 0xffffffff) return null;
    if (i > 1) z.push(from);
    if (drift > 0)
      for (let step = 1; step < count; ++step)
        z.push(from + (to - from) * (step / count));
    previous = next;
  }
  return { x: levels.x, z };
}
