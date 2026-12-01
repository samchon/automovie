import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Prepare a trajectory frame: linear between its samples, heading the way it
 * moves (or as its samples say), kept while it stands. Each span between two
 * samples is one record, its differences and its heading laid once.
 *
 * Moved unchanged from `HumanFormation` to keep that file under the
 * repository's 500-line limit; its caller and behaviour are unchanged.
 * Parameter frame: The trajectory frame.
 * Returns: The frame's origin and heading at a film second.
 * When the trajectory has no sample.
 */
export function prepareFormationTrajectoryFrame(
  frame: IAutoMovieMotionHumanFormationTrajectory,
): (t: number) => formationTrajectoryFrame.IPlace {
  const s: readonly IAutoMovieMotionHumanFormation.ISample[] = frame.samples;
  if (s.length === 0) throw new RangeError("A trajectory frame has no samples");

  // The heading of the last moving span at or before a span, else of the
  // first after it.
  const spans: ISpanHeadings = headings(s);
  const records: ISpan[] = [];
  for (let i: number = 0; i <= Math.max(0, s.length - 2); ++i) {
    const a: IAutoMovieMotionHumanFormation.ISample = s[i]!;
    const b: IAutoMovieMotionHumanFormation.ISample =
      s[Math.min(i + 1, s.length - 1)]!;
    const k: number = Math.min(i, s.length - 2);
    records.push({
      start: a.seconds,
      length: b.seconds - a.seconds,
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
    (index: number): number => s[index]!.seconds,
    "next",
  );
  return (t: number): formationTrajectoryFrame.IPlace => {
    // The last span start at or before the time, at most the second to last
    // sample, found by bisection: a steered crowd's trajectory holds a sample
    // every film frame, and every member reads it at every frame.
    const r: ISpan = records[spanAt(t)]!;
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

/*
 * Companion types of `formationTrajectoryFrame`.
 */
export namespace formationTrajectoryFrame {
  /*
   * A frame's origin and heading at a second.
   */
  export interface IPlace {
    /*
     * The frame's origin, world metres.
     */
    at: IAutoMovieVector3;

    /*
     * The frame's heading, degrees about +Y from +Z.
     */
    heading: number;
  }
}

/*
 * One span between two samples: where it starts, its length, its first sample,
 * the differences to its second, the turn between their headings when they
 * carry them, and the heading it keeps otherwise.
 */
interface ISpan {
  start: number;
  length: number;
  a: IAutoMovieMotionHumanFormation.ISample;
  dx: number;
  dy: number;
  dz: number;
  turn: number | undefined;
  kept: number;
}

/*
 * Each span's nearest moving heading: `before[k]` the heading of the last
 * moving span at or before span k, `after[k]` of the first at or after it,
 * null where none moves.
 */
interface ISpanHeadings {
  before: readonly (number | null)[];
  after: readonly (number | null)[];
}

function headings(
  s: readonly IAutoMovieMotionHumanFormation.ISample[],
): ISpanHeadings {
  const own: (number | null)[] = Array.from(
    { length: Math.max(0, s.length - 1) },
    (_: unknown, k: number): number | null => {
      const p: IAutoMovieMotionHumanFormation.ISample = s[k]!;
      const q: IAutoMovieMotionHumanFormation.ISample = s[k + 1]!;
      return Math.hypot(q.x - p.x, q.z - p.z) < 1e-9
        ? null
        : (Math.atan2(q.x - p.x, q.z - p.z) * 180) / Math.PI;
    },
  );
  const before: (number | null)[] = [];
  for (let k: number = 0; k < own.length; ++k)
    before.push(own[k] ?? before[k - 1] ?? null);
  const after: (number | null)[] = new Array(own.length).fill(null);
  for (let k: number = own.length - 1; k >= 0; --k)
    after[k] = own[k] ?? after[k + 1] ?? null;
  return { before, after };
}
