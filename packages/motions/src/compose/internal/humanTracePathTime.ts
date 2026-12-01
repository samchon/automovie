import type { IHumanKnotTimingLimit } from "../../posture/internal/IHumanKnotTimingLimit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanKnotTrajectory } from "../../posture/internal/prepareHumanKnotTrajectory";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../posture/internal/IPrepareHumanKnotTrajectoryTrajectory";
import type { IHumanTracePathSpan } from "./IHumanTracePathSpan";
import type { IHumanTracePathTimed } from "./IHumanTracePathTimed";

/*
 * The greatest chord error of a timing grid interval, metres: a tenth of a
 * millimetre, below the contact tolerance (`contact.point`).
 */
const HUMAN_TRACE_PATH_PRECISION: number = 1e-4;

/*
 * The greatest share by which a rate or acceleration may pass its limit
 * between TOPP-RA's gridpoints.
 */
const HUMAN_TRACE_PATH_OVERSHOOT: number = 0.02;

/*
 * Time a path through its via points under one limit box, rest to rest, and
 * at rest at every pen transition.
 *
 * A via point lies on the surface when its height is within `touch` of the
 * frame's XZ plane. Each surface point next to a point off the surface is a
 * rest, so the path splits there into rest-to-rest pieces: a pen-down
 * stretch is its own piece through points of no height, and its minimum-jerk
 * curve then has no height anywhere, where one curve through the whole path
 * would bend off the surface, or through it, next to a lift. A path with no
 * lift is one piece.
 * Parameter points: The via points, two or more, consecutive points
 * distinct.
 * Parameter limit: The greatest rate and acceleration of each coordinate.
 * Parameter touch: The height within which a point lies on the surface,
 * metres.
 * Returns: The timed path, shared with every earlier call of the same
 * points, limits and touch: the timing is pure, and a law sizes its phase
 * by `length` before `along` times the same path again.
 */
export function humanTracePathTime(
  points: readonly IAutoMovieVector3[],
  limit: IHumanKnotTimingLimit,
  touch: number,
): IHumanTracePathTimed {
  const key: string = JSON.stringify([points, limit.velocity, limit.acceleration, touch]);
  const known: IHumanTracePathTimed | undefined = TIMED.get(key);
  if (known !== undefined) {
    // Most recently used last, so the oldest entry is the one evicted.
    TIMED.delete(key);
    TIMED.set(key, known);
    return known;
  }
  const timed: IHumanTracePathTimed = timeOnce(points, limit, touch);
  TIMED.set(key, timed);
  if (TIMED.size > TIMED_CAPACITY)
    TIMED.delete(TIMED.keys().next().value!);
  return timed;
}

/* The timings already computed, least recently used first. */
const TIMED: Map<string, IHumanTracePathTimed> = new Map();

/* How many timings are kept: a production's distinct traced paths. */
const TIMED_CAPACITY: number = 256;

/* `humanTracePathTime` without its memo. */
function timeOnce(
  points: readonly IAutoMovieVector3[],
  limit: IHumanKnotTimingLimit,
  touch: number,
): IHumanTracePathTimed {
  function on(p: IAutoMovieVector3): boolean { return Math.abs(p.y) <= touch; }
  const cuts: number[] = [0];
  for (let k: number = 1; k + 1 < points.length; ++k)
    if (on(points[k]!) && (!on(points[k - 1]!) || !on(points[k + 1]!)))
      cuts.push(k);
  cuts.push(points.length - 1);
  const pieces: IPiece[] = [];
  let clock: number = 0;
  for (let i: number = 0; i + 1 < cuts.length; ++i) {
    const knots: readonly IAutoMovieVector3[] = points.slice(
      cuts[i]!,
      cuts[i + 1]! + 1,
    );
    const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
      knots.map((p) => ({ position: [p.x, p.y, p.z], dwell: 0 })),
      {
        kind: "optimal",
        segments: knots.slice(1).map((): IHumanKnotTimingLimit => limit),
        precision: HUMAN_TRACE_PATH_PRECISION,
        overshoot: HUMAN_TRACE_PATH_OVERSHOOT,
      },
    );
    const duration: number = trajectory.end - trajectory.start;
    pieces.push({ from: clock, to: clock + duration, trajectory, surface: knots.every(on) });
    clock += duration;
  }
  return {
    duration: clock,
    surfaces: pieces
      .filter((piece: IPiece): boolean => piece.surface)
      .map((piece: IPiece): IHumanTracePathSpan => ({ from: piece.from, to: piece.to })),
    at: (seconds: number): IAutoMovieVector3 => {
      let piece: IPiece = pieces[0]!;
      for (const next of pieces) if (next.from <= seconds) piece = next;
      const p: number[] = piece.trajectory.position(
        piece.trajectory.start + seconds - piece.from,
      );
      return { x: p[0]!, y: p[1]!, z: p[2]! };
    },
  };
}

/*
 * One rest-to-rest piece of a timed path: its stretch of the timing, its
 * curve, and whether its via points all lie on the surface.
 */
interface IPiece {
  from: number;
  to: number;
  trajectory: IPrepareHumanKnotTrajectoryTrajectory;
  surface: boolean;
}
