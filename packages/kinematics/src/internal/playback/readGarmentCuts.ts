import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionGarmentCut,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Motion } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";

/**
 * Read the cuts of a worn garment on the clock of its boundaries, with the edge of each
 * blade where its prop holds it.
 *
 * @param times Film second of each boundary.
 */
export function readGarmentCuts(
  reader: Reader,
  cuts: readonly IAutoMovieMotionGarmentCut[],
  times: readonly number[],
  path: (string | number)[],
): IAutoMovieResult<readonly Motion.ICut[], IAutoMovieCompilerFinding, null> {
  const known: Set<string> = new Set();
  const rows: Motion.ICut[] = [];
  for (const [i, cut] of cuts.entries()) {
    const { id, start, end } = cut;
    if (known.has(id)) return motionFailure("motion.soft", "duplicate", id, "one cut per id",
      "Two cuts of this garment have the same id.", [...path, i, "id"]);
    known.add(id);
    if (!(start >= 0 &&
      start < end &&
      end <= reader.interval.end)) return motionFailure("motion.soft", "range", start,
      `an interval within 0 and ${reader.interval.end} s that begins before it ends`,
      "The cut lies outside the performance.", [...path, i, "start"]);
    if (cut.type === "line") {
      rows.push({
        type: "line",
        id,
        panel: cut.panel,
        points: cut.points,
        start,
        end,
      });
      continue;
    }
    const edges: Motion.IBladeCut["edges"][number][] = [];
    for (const filmSecond of times) {
      if (filmSecond < start || filmSecond > end) {
        edges.push(null);
        continue;
      }
      const ends: IAutoMovieVector3[] = [];
      for (const side of ["from", "to"] as const) {
        const read = reader.prop(cut.prop, { filmSecond }, cut[side]);
        if (!read.success) return motionFailure("motion.soft", "reference", cut[side], "a site of the prop at every step of the cut",
          read.errors[0]!.reason, [...path, i, side]);
        ends.push(read.value.position);
      }
      edges.push([ends[0]!, ends[1]!]);
    }
    rows.push({ type: "blade", id, edges });
  }
  return { success: true, value: rows };
}
