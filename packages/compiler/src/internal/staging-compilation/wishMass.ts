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
import type { IMoving } from "./IMoving";
import type { IPosedTarget } from "./IPosedTarget";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { locateStatement } from "./locateStatement";
import { massAt } from "./massAt";
import { meetByRoot } from "./meetByRoot";
import { openAxes } from "./openAxes";
import { ownersOfFrame } from "./ownersOfFrame";
import { readPose } from "./readPose";
import { stagingFinding } from "./stagingFinding";
import { statementInterval } from "./statementInterval";

type IWish = AutoMovieKinematicsMassMovement.IWish;

/**
 * List the places that are wanted of the common mass of a group, in order of time.
 *
 * A wish for the mass says so itself. A pose that was solved because a wish needs the root
 * says where the mass has to be then. When both ask at one second, the one for the mass
 * counts alone.
 *
 * A wish that leaves a direction open which no axes of the world tell is refused, because the
 * mass would be held in that direction without anyone asking for it.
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
      const open: IAutoMovieStagingResult<readonly boolean[]> = openFor(second, wish);
      if (!open.success) return open;
      const isOpen: readonly boolean[] = open.value;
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
    const side: AutoMovieCompilerSide = sideAt(second);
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

  /** In which axes of the world a wish leaves the mass free. */
  function openFor(second: number, { address, statement, frames }: IAutoMovieResolvedStatement): IAutoMovieStagingResult<readonly boolean[]> {
    const hold = statement.type === "goal" && statement.aim.type === "frame" ? (statement.aim.hold ?? {}) : {};
    const isOpen: readonly boolean[] = (["x", "y", "z"] as const).map((name) => hold[name]?.type === "open");
    if (!isOpen.includes(true)) return { success: true, value: isOpen };
    const target: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [frames[0]!], second, sideAt(second));
    if (!target.success) return target;
    const value: readonly boolean[] | null = openAxes(target.value[0]!.at.rotation, isOpen);
    if (value !== null) return { success: true, value };
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "unsupported",
          segments: [...locateStatement(staging.staging.statements, address), "aim", "hold"],
          value: statement.id,
          expected: "Open directions that are lines or planes along the axes of the world",
          reason: `At ${second} s the wish leaves a common mass free in a direction aslant to the world, and the engine cannot move a mass freely along such a direction yet.`,
          fix: "State the wish in a frame whose open directions lie along the axes of the world, or state that direction too.",
        }),
      ],
    };
  }

  function sideAt(second: number): AutoMovieCompilerSide {
    return second === schedule.seconds[0] ? "right" : "left";
  }
}
