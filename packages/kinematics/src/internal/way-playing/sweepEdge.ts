import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IMoving } from "../frame-moving/IMoving";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { linkFrame } from "../staging-reporting/linkFrame";

/**
 * Read the surface that an edge sweeps against the root of a body, as a line that is led along one way.
 *
 * A part that is divided before it moves needs the whole cut beforehand. Its rest places are stated in the frame of
 * the root, so the edge is read there. The line is that of the end that goes farther, and the way is the edge as it stands
 * in the middle of the time. Only the way up to the farthest place counts, because what goes back cuts nothing more.
 *
 * @param ends The frames of both ends, whose bodies exist over the whole time with the one that is cut.
 * @returns `null` where the edge has no length or does not move across itself.
 */
export function sweepEdge(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  ends: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<ISweptEdge | null> {
  const near: number = timed.staging.staging.tolerance.distance;
  const root: IAutoMovieResolvedFrame = linkFrame(body, 0);
  const seconds: readonly number[] = Array.from(
    { length: STRETCHES + 1 },
    (_, k) => (k === STRETCHES ? end : start + ((end - start) * k) / STRETCHES),
  );
  const places: (readonly [IAutoMovieVector3, IAutoMovieVector3])[] = [];
  for (const second of seconds) {
    const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [root, ...ends],
      second,
      second === start ? "right" : "left",
    );
    if (!read.success) return read;
    const [base, a, b] = read.value as readonly [IMoving, IMoving, IMoving];
    const seen: IMoving = invertMotion(base);
    places.push([
      carryMotion(seen, a).at.position,
      carryMotion(seen, b).at.position,
    ]);
  }

  const [from, to] = places[STRETCHES / 2]!;
  const into: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const long: number = AutoMovieGeometryVector3.length(into);
  if (long <= near) return { success: true, value: null };
  const unitInto: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(into, 1 / long);
  /** How far each end has come from its begin, square to the edge. */
  const waysOf = (which: 0 | 1): readonly number[] => {
    const startPlace: IAutoMovieVector3 = places[0]![which];
    return places.map((both) =>
      AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.cross(
          AutoMovieGeometryVector3.subtract(both[which], startPlace),
          unitInto,
        ),
      ),
    );
  };
  const ways0: readonly number[] = waysOf(0);
  const ways1: readonly number[] = waysOf(1);
  const far: number = Math.max(...ways0);
  const other: number = Math.max(...ways1);
  if (Math.max(far, other) <= near) return { success: true, value: null };
  // Reuse the sampled places when the second end travels farther instead of re-evaluating frameMotion.
  const swapped: boolean = other > far;
  const lead: 0 | 1 = swapped ? 1 : 0;
  const follow: 0 | 1 = swapped ? 0 : 1;
  const chosenWays: readonly number[] = swapped ? ways1 : ways0;
  const chosenFar: number = swapped ? other : far;
  const chosenInto: IAutoMovieVector3 = swapped
    ? AutoMovieGeometryVector3.subtract(from, to)
    : into;
  const count: number = chosenWays.indexOf(chosenFar) + 1;
  const path: Float64Array = new Float64Array(3 * count);
  const outSeconds: Float64Array = new Float64Array(count);
  let off: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const pair = places[i]!;
    const a: IAutoMovieVector3 = pair[lead];
    const b: IAutoMovieVector3 = pair[follow];
    path[3 * i] = a.x;
    path[3 * i + 1] = a.y;
    path[3 * i + 2] = a.z;
    outSeconds[i] = seconds[i]!;
    const d: number = AutoMovieGeometryVector3.distance(
      b,
      AutoMovieGeometryVector3.add(a, chosenInto),
    );
    if (d > off) off = d;
  }
  return {
    success: true,
    value: {
      path,
      seconds: outSeconds,
      into: chosenInto,
      off,
    },
  };
}

/** Stretches into which the time of the cut is divided. A quarter of a circle leaves its chord by 3 in 1,000 then. */
const STRETCHES: number = 10;

/** What an edge sweeps, in the frame in which the rest places of the part are stated. */
interface ISweptEdge
  extends Required<
    Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds" | "into">
  > {
  /** Greatest distance of its other end from the end of that way, metres. */
  readonly off: number;
}
