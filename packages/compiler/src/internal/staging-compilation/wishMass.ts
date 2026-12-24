import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITimed } from "./ITimed";
import { massAt } from "./massAt";
import { meetByRoot } from "./meetByRoot";
import { ownersOfFrame } from "./ownersOfFrame";
import { readPose } from "./readPose";
import { statementInterval } from "./statementInterval";

type IWish = AutoMovieKinematicsMassMovement.IWish;

/**
 * List the places that are wanted of the common mass of a group, in order of time.
 *
 * A wish for the mass says so itself. A pose that was solved because a wish needs the root
 * says where the mass has to be then. When both ask at one second, the one for the mass
 * counts alone.
 *
 * @param targets The poses through which the movement was led.
 */
export function wishMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases }: IMassGroup,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<readonly IWish[]> {
  const { passes, staging, schedule } = timed;
  const { start } = phases[0]!.interval;
  const { end } = phases.at(-1)!.interval;
  const bodiesAt = (second: number): readonly number[] => phases.find(({ interval }) => second <= interval.end)!.bodies;
  const isInside = (second: number): boolean => start < second && second <= end;
  const wishes: IWish[] = [];

  for (const [number, wish] of staging.statements.entries()) {
    const { statement, frames, rank } = wish;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    const own = frames[1]!;
    if (own.type !== "derived" || own.rule.type !== "mass" || !own.bodies.includes(body)) continue;
    if (ownersOfFrame(frames[0]!).includes(body)) continue;
    const interval = statementInterval(staging, schedule.seconds, number);
    for (const second of new Set([interval.start, interval.end])) {
      if (!isInside(second)) continue;
      const centre: IAutoMovieStagingResult<IAutoMovieVector3> = wishedCentre(second, wish);
      if (!centre.success) return centre;
      const { x, y, z } = centre.value;
      const isOpen: readonly boolean[] = openAxes(timed, wish);
      wishes.push({
        second,
        centre: [isOpen[0] ? null : x, isOpen[1] ? null : y, isOpen[2] ? null : z],
        statement: number,
        rank,
        weight: 1,
      });
    }
  }
  for (const { second, statements, laid, knot } of targets) {
    if (!isInside(second) || !laid.some((one) => one.body === body && one.root)) continue;
    if (wishes.some((one) => one.second === second)) continue;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(passes, staging, knot.pose, bodiesAt(second));
    if (!mass.success) return mass;
    const { x, y, z } = mass.value.centre;
    const statement: number = statements.reduce((best, one) =>
      (staging.statements[one]!.rank ?? Infinity) < (staging.statements[best]!.rank ?? Infinity) ? one : best,
    );
    wishes.push({ second, centre: [x, y, z], statement, rank: staging.statements[statement]!.rank, weight: 1 });
  }
  return { success: true, value: wishes.sort((a, b) => a.second - b.second || a.statement - b.statement) };

  /** Where the mass is when the root is shifted so far that the wish is met. */
  function wishedCentre(second: number, wish: IAutoMovieResolvedStatement): IAutoMovieStagingResult<IAutoMovieVector3> {
    const side: AutoMovieCompilerSide = second === schedule.seconds[0] ? "right" : "left";
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes, staging, pieces, bodies: staging.bodies.keys(), second, side,
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(passes, staging, pose.value, bodiesAt(second));
    if (!mass.success) return mass;
    const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(timed, pieces, pose.value, second, wish, body);
    if (!met.success) return met;
    const placeIn = ({ bodies }: IAutoMovieResolvedPose): IAutoMovieVector3 =>
      bodies.find((one) => one.body === body)!.root.position;
    return {
      success: true,
      value: AutoMovieGeometryVector3.add(
        mass.value.centre,
        AutoMovieGeometryVector3.subtract(placeIn(met.value), placeIn(pose.value)),
      ),
    };
  }
}

/**
 * Tell in which axes of the world a wish leaves the mass free.
 *
 * A direction that is open keeps the place of the movement so far where it runs along no axis
 * of the world, or where the weight does not. A free place cannot be written in those cases.
 */
function openAxes(
  { staging }: ITimed,
  { statement, frames }: IAutoMovieResolvedStatement,
): readonly boolean[] {
  const target = frames[0]!;
  const { x, y, z }: IAutoMovieVector3 = staging.staging.gravity;
  const isUpright: boolean = [x, y, z].filter((one) => one !== 0).length <= 1;
  const isAlong: boolean =
    target.type === "fixed" &&
    target.body === -1 &&
    [target.transform.rotation.x, target.transform.rotation.y, target.transform.rotation.z].every((one) => one === 0);
  const hold = statement.type === "goal" && statement.aim.type === "frame" ? (statement.aim.hold ?? {}) : {};
  return (["x", "y", "z"] as const).map((name) => isUpright && isAlong && hold[name]?.type === "open");
}
