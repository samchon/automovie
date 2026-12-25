import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStrike } from "../strike-resolving/IStrike";

/**
 * Whether both sides of a strike are together at its second.
 *
 * The end of a goal has to be where it is wanted, in the directions that the goal holds at a number. A
 * touch that was found needs its two points at one place, because another movement may have led them
 * apart since. The sides of a declared relation are together by its own statement.
 *
 * @param pieces The movement. What comes before the second counts.
 */
export function arrivesAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { kind, statement, second, a, b, target }: IStrike,
): boolean {
  const { staging, schedule: { seconds } } = timed;
  const { tolerance } = staging.staging;
  if (kind === "touch") {
    // A body that begins there has only that second behind it.
    const isFirst: boolean = [a.body, b.body].some(
      (body) => seconds[staging.bodies[body]!.from] === second,
    );
    const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [a, b.frame!],
      second,
      isFirst ? "right" : "left",
    );
    return both.success &&
      AutoMovieGeometryVector3.distance(both.value[0]!.at.position, both.value[1]!.at.position) <= tolerance.distance;
  }
  const { statement: goal } = staging.statements[statement]!;
  if (target === null || goal.type !== "goal" || goal.aim.type !== "frame")
    return true;
  const { hold = {}, tolerance: own } = goal.aim;
  const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [target, a],
    second,
    "left",
  );
  if (!read.success) return false;
  const [there, end] = read.value as [IMoving, IMoving];
  const way: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(there.at.rotation),
    AutoMovieGeometryVector3.subtract(end.at.position, there.at.position),
  );
  return (["x", "y", "z"] as const).every((name) => {
    const direction = hold[name];
    const value: unknown = direction === undefined
      ? 0
      : direction.type === "held"
        ? direction.value
        : null;
    return typeof value !== "number" || Math.abs(way[name] - value) <= (own?.distance ?? tolerance.distance);
  });
}
