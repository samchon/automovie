import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
} from "@automovie/interface";

import type { IFormationTrajectorySpan } from "./IFormationTrajectorySpan";
import type { IFormationTrajectorySpanHeadings } from "./IFormationTrajectorySpanHeadings";
import type { IPlace as IFormationTrajectoryFramePlace } from "./formation-trajectory-frame/IPlace";
import { readFormationTrajectoryHeadings } from "./readFormationTrajectoryHeadings";

/**
 * Prepare a trajectory frame: linear between its samples, heading the way it
 * moves (or as its samples say), kept while it stands. Each span between two
 * samples is one record, its differences and its heading laid once.
 *
 * Moved unchanged from `HumanFormation` to keep that file under the
 * repository's 500-line limit; its caller and behaviour are unchanged.
 *
 * @param frame The trajectory frame.
 * @returns The frame's origin and heading at a film second.
 * @throws {RangeError} When the trajectory has no sample.
 */
export function prepareFormationTrajectoryFrame(
  frame: IAutoMovieMotionHumanFormationTrajectory,
): (t: number) => IFormationTrajectoryFramePlace {
  const s: readonly IAutoMovieMotionHumanFormation.ISample[] = frame.samples;
  if (s.length === 0) throw new RangeError("A trajectory frame has no samples");

  // The heading of the last moving span at or before a span, else of the
  // first after it.
  const spans: IFormationTrajectorySpanHeadings = readFormationTrajectoryHeadings(
    s,
  );
  const records: IFormationTrajectorySpan[] = [];
  for (let i: number = 0; i <= Math.max(0, s.length - 2); ++i) {
    const a: IAutoMovieMotionHumanFormation.ISample = s[i]!;
    const b: IAutoMovieMotionHumanFormation.ISample =
      s[Math.min(i + 1, s.length - 1)]!;
    const k: number = Math.min(i, s.length - 2);
    records.push({
      start: a.time,
      length: b.time - a.time,
      a,
      dx: b.x - a.x,
      dy: b.y - a.y,
      dz: b.z - a.z,
      // A trajectory that carries its headings (a wheel) turns as they say,
      // read between samples along the shorter arc, so two samples written
      // either side of the ±180 seam do not spin the frame the long way round.
      turn:
        a.heading !== undefined && b.heading !== undefined
          ? AutoMovieEngineMath.wrapDegrees(b.heading - a.heading)
          : undefined,
      kept: spans.before[k] ?? spans.after[k + 1] ?? 0,
    });
  }
  const spanAt: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareSegment
  > = AutoMovieEngineKeyframeSearch.prepareSegment(
    s.length,
    (index: number): number => s[index]!.time,
    "next",
  );
  return (t: number): IFormationTrajectoryFramePlace => {
    // The last span start at or before the time, at most the second to last
    // sample, found by bisection: a steered crowd's trajectory holds a sample
    // every film frame, and every member reads it at every frame.
    const r: IFormationTrajectorySpan = records[spanAt(t)]!;
    const u: number =
      r.length <= 0 ? 0 : Math.min(1, Math.max(0, (t - r.start) / r.length));
    return {
      at: {
        x: r.a.x + r.dx * u,
        y: r.a.y + r.dy * u,
        z: r.a.z + r.dz * u,
      },
      heading:
        r.turn !== undefined ? r.a.heading! + r.turn * u : r.kept,
    };
  };
}
