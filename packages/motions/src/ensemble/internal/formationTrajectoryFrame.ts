import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A trajectory frame at a second: linear between its samples, heading the way it
 * moves (or as its samples say), kept while it stands.
 *
 * Moved unchanged from `HumanFormation` to keep that file under the
 * repository's 500-line limit; its caller and behaviour are unchanged.
 */
export function formationTrajectoryFrame(
  frame: IAutoMovieMotionHumanFormationTrajectory,
  seconds: number,
): formationTrajectoryFrame.IPlace {
  const s: readonly IAutoMovieMotionHumanFormation.ISample[] = frame.samples;
  if (s.length === 0) throw new RangeError("A trajectory frame has no samples");

  // The last span start at or before the second, at most the second to last
  // sample, found by bisection: a steered crowd's trajectory holds a sample
  // every film frame, and every member reads it at every frame.
  let i: number = 0;
  let hi: number = Math.max(0, s.length - 2);
  while (i < hi) {
    const mid: number = (i + hi + 1) >> 1;
    if (s[mid]!.seconds <= seconds) i = mid;
    else hi = mid - 1;
  }
  const a: IAutoMovieMotionHumanFormation.ISample = s[i]!;
  const b: IAutoMovieMotionHumanFormation.ISample =
    s[Math.min(i + 1, s.length - 1)]!;
  const span: number = b.seconds - a.seconds;
  const u: number =
    span <= 0 ? 0 : Math.min(1, Math.max(0, (seconds - a.seconds) / span));
  // A trajectory that carries its headings (a wheel) turns as they say, read
  // between samples along the shorter arc, so two samples written either
  // side of the ±180 seam do not spin the frame the long way round.
  if (a.heading !== undefined && b.heading !== undefined)
    return {
      at: {
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        z: a.z + (b.z - a.z) * u,
      },
      heading:
        a.heading + AutoMovieEngineMath.wrapDegrees(b.heading - a.heading) * u,
    };
  // The heading of the last moving span at or before this one, else of the
  // first after it. A member that stopped reads it at every later frame, so
  // the nearest moving span each way is found once per trajectory.
  const k: number = Math.min(i, s.length - 2);
  const spans: ISpanHeadings = headings(s);
  return {
    at: {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      z: a.z + (b.z - a.z) * u,
    },
    heading: spans.before[k] ?? spans.after[k + 1] ?? 0,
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
 * Each span's nearest moving heading: `before[k]` the heading of the last
 * moving span at or before span k, `after[k]` of the first at or after it,
 * null where none moves.
 */
interface ISpanHeadings {
  before: readonly (number | null)[];
  after: readonly (number | null)[];
}

// A trajectory's samples are a readonly value, so its spans' headings are kept
// with the samples they are read from.
const spanHeadings: WeakMap<
  readonly IAutoMovieMotionHumanFormation.ISample[],
  ISpanHeadings
> = new WeakMap();

function headings(
  s: readonly IAutoMovieMotionHumanFormation.ISample[],
): ISpanHeadings {
  const known: ISpanHeadings | undefined = spanHeadings.get(s);
  if (known !== undefined) return known;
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
  const made: ISpanHeadings = { before, after };
  spanHeadings.set(s, made);
  return made;
}
