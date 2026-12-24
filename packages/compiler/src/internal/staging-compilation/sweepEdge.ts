import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { carryMotion } from "./carryMotion";
import { frameMotion } from "./frameMotion";
import { invertMotion } from "./invertMotion";

/** Stretches into which the time of the cut is divided. A quarter of a circle leaves its chord by 3 in 1,000 then. */
const STRETCHES: number = 10;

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
  const root: IAutoMovieResolvedFrame = {
    type: "fixed",
    body,
    link: 0,
    site: -1,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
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
  /** How far each end has come from its begin, square to the edge. */
  const waysOf = (which: 0 | 1): readonly number[] =>
    places.map((both) =>
      AutoMovieGeometryVector3.length(
        AutoMovieGeometryVector3.cross(
          AutoMovieGeometryVector3.subtract(both[which], places[0]![which]),
          AutoMovieGeometryVector3.scale(into, 1 / long),
        ),
      ),
    );
  const ways: readonly number[] = waysOf(0);
  const [far, other]: readonly [number, number] = [
    Math.max(...ways),
    Math.max(...waysOf(1)),
  ];
  if (Math.max(far, other) <= near) return { success: true, value: null };
  if (other > far)
    return sweepEdge(timed, pieces, body, [ends[1], ends[0]], { start, end });
  const count: number = ways.indexOf(far) + 1;
  const passed = places.slice(0, count);
  return {
    success: true,
    value: {
      path: Float64Array.from(passed.flatMap(([{ x, y, z }]) => [x, y, z])),
      seconds: Float64Array.from(seconds.slice(0, count)),
      into,
      off: Math.max(
        ...passed.map(([a, b]) =>
          AutoMovieGeometryVector3.distance(
            b,
            AutoMovieGeometryVector3.add(a, into),
          ),
        ),
      ),
    },
  };
}

/** What an edge sweeps, in the frame in which the rest places of the part are stated. */
interface ISweptEdge
  extends Required<
    Pick<AutoMoviePhysicsLooseSimulation.ICut, "path" | "seconds" | "into">
  > {
  /** Greatest distance of its other end from the end of that way, metres. */
  readonly off: number;
}
