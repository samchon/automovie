import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import { shortestTurn } from "../frame-moving/shortestTurn";
import { turnsOver } from "../frame-moving/turnsOver";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { framesBelow } from "../frame-owners/framesBelow";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IMissingTurns } from "../target-solving/IMissingTurns";
import { missingTurns } from "../target-solving/missingTurns";

/**
 * Tell how many whole turns the root of a body makes in a flight beside the shortest one.
 *
 * A goal on a frame of the body can state them, for a second within the flight or at its end. Its
 * joints may have made some of them already, and the root makes the rest. Behind that second the
 * body goes on by the shortest way to where it lands. Without such a goal the movement itself tells
 * the count.
 *
 * @param movement The movement so far, with the poses of its targets.
 * @returns The turns with their axis in the world, or `null` when the shortest one is what is asked.
 */
export function turnsOfFlight(
  timed: ITimed,
  movement: Pick<IMovement, "pieces">,
  body: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieStagingResult<IAutoMovieStagingAimFrame.ITurns | null> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { pieces } = movement;
  const { start, end } = interval;
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
    bodies: Iterable<number>,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
  let last: { readonly statement: number; readonly second: number; readonly turns: IAutoMovieStagingAimFrame.ITurns } | null = null;
  for (
    const [statement, { statement: goal, frames: [, own] }] of
    staging.statements.entries()
  ) {
    if (
      goal.type !== "goal" ||
      goal.aim.type !== "frame" ||
      goal.aim.turns === undefined
    )
      continue;
    if (own?.type !== "fixed" || own.body !== body) continue;
    const { start: second }: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      statement,
    );
    if (
      start < second &&
      second <= end &&
      (last === null ||
      last.second < second)
    )
      last = { statement, second, turns: goal.aim.turns };
  }
  if (last === null) {
    const attitudes: IAutoMovieStagedCurve[] = [];
    let next = start;
    const spans = pieces
      .filter((one) => one.body === body && one.interval.start < end && start < one.interval.end)
      .sort((a, b) => a.interval.start - b.interval.start);
    for (const piece of spans) {
      if (piece.interval.start > next || piece.attitude === null)
        return { success: true, value: null };
      attitudes.push(piece.attitude);
      next = piece.interval.end;
    }
    return {
      success: true,
      value: next < end ? null : turnsOver(attitudes, interval),
    };
  }
  const [within, wanted] = staging.statements[last.statement]!.frames;
  const needed: Set<number> = new Set([body]);
  if (within !== undefined) {
    for (const one of bodiesOfFrame(within)) needed.add(one);
    for (const frame of framesBelow(timed, within, last.second)) needed.add(frame.body);
  }
  if (wanted !== undefined) {
    for (const one of bodiesOfFrame(wanted)) needed.add(one);
    for (const frame of framesBelow(timed, wanted, last.second)) needed.add(frame.body);
  }
  const from: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
    start,
    "right",
    needed,
  );
  if (!from.success) return from;
  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
    last.second,
    "left",
    needed,
  );
  if (!there.success) return there;
  const lands: IAutoMovieStagingResult<IAutoMovieResolvedPose> =
    last.second === end ? there : read(end, "left", [body]);
  if (!lands.success) return lands;
  const missing: IAutoMovieStagingResult<IMissingTurns> = missingTurns(
    timed,
    movement,
    last.statement,
    last.second,
    from.value,
    there.value,
    last.turns,
  );
  if (!missing.success) return missing;
  const { axis, count: own } = missing.value;
  // At landing the shortest way to the goal is already the whole shortest way.
  if (last.second === end)
    return { success: true, value: own === 0 ? null : { axis, count: own } };
  const [first, middle, landed] = [from.value, there.value, lands.value].map(
    ({ bodies }): IAutoMovieQuaternion => bodies.find((one) => one.body === body)!.root.rotation,
  ) as [IAutoMovieQuaternion, IAutoMovieQuaternion, IAutoMovieQuaternion];
  const about = (turn: IAutoMovieVector3): number => AutoMovieGeometryVector3.dot(
    turn,
    axis,
  );
  // Two shortest turns after each other can make one circle more or less than the shortest of both.
  const around: number = about(shortestTurn(first, middle)) + about(shortestTurn(middle, landed)) -
    about(shortestTurn(first, landed));
  const count: number = own + Math.round(around / (2 * Math.PI));
  return { success: true, value: count === 0 ? null : { axis, count } };
}
