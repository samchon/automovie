import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { meetByRoot } from "../contact-resting/meetByRoot";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massAlong } from "./massAlong";
import { massAt } from "./massAt";

/**
 * List the places that are wanted of the common mass of a group, in order of time.
 *
 * A wish for the mass says so itself. A pose that was solved because a wish needs the root
 * says where the mass has to be then. When both ask at one second, the one for the mass
 * counts alone.
 *
 * Behind what is finished now no pose was solved yet. A wish for the root there tells where the way
 * leads that the body has so far, so the mass sets off towards it.
 *
 * A wish that leaves axes of its frame open leaves the mass free along these, however they lie
 * in the world.
 *
 * @param targets The poses through which the movement was led.
 */
export function wishMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases, until }: IMassGroup,
  targets: readonly IPosedTarget[],
): IAutoMovieStagingResult<readonly IWish[]> {
  const { passes, staging, schedule } = timed;
  const { start } = phases[0]!.interval;
  const { end } = phases.at(-1)!.interval;
  const bodiesAt = (second: number): readonly number[] => phases.find(
    ({ interval }) => second <= interval.end,
  )!.bodies;
  const isInside = (second: number): boolean => start < second && second <= end;
  const wishes: IWish[] = [];

  for (const [number, wish] of staging.statements.entries()) {
    const { statement, frames, rank } = wish;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    const own = frames[1]!;
    if (
      own.type !== "derived" ||
      own.rule.type !== "mass" ||
      !own.bodies.includes(body)
    )
      continue;
    if (ownersOfFrame(frames[0]!).includes(body)) continue;
    const interval = statementInterval(staging, schedule.seconds, number);
    for (const second of new Set([interval.start, interval.end])) {
      if (!isInside(second)) continue;
      const centre: IAutoMovieStagingResult<IAutoMovieVector3> = wishedCentre(
        second,
        wish,
      );
      if (!centre.success) return centre;
      const along: IAutoMovieStagingResult<IWish["along"]> = alongOf(
        second,
        wish,
        centre.value,
      );
      if (!along.success) return along;
      wishes.push({
        second,
        along: along.value,
        statement: number,
        rank,
        weight: 1,
      });
    }
  }
  for (const { second, statements, laid, knot } of targets) {
    if (!isInside(second) || !laid.some((one) => one.body === body && one.root))
      continue;
    if (wishes.some((one) => one.second === second)) continue;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      knot.pose,
      bodiesAt(second),
    );
    if (!mass.success) return mass;
    const statement: number = statements.reduce((best, one) =>
      (staging.statements[one]!.rank ?? Infinity) < (staging.statements[best]!.rank ?? Infinity)
        ? one
        : best,
    );
    wishes.push({
      second,
      along: massAlong(mass.value.centre),
      statement,
      rank: staging.statements[statement]!.rank,
      weight: 1,
    });
  }
  for (const [number, wish] of staging.statements.entries()) {
    const { statement, frames, rank } = wish;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    const own = frames[1]!;
    if (
      own.type !== "fixed" ||
      own.body !== body ||
      own.link !== 0 ||
      ownersOfFrame(frames[0]!).includes(body)
    )
      continue;
    const second: number = statementInterval(
      staging,
      schedule.seconds,
      number,
    ).start;
    if (
      second <= until ||
      !isInside(second) ||
      wishes.some((one) => one.second === second)
    )
      continue;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: bodiesAt(second),
      second,
      side: sideAt(second),
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodiesAt(second),
    );
    if (!mass.success) return mass;
    const along: IAutoMovieStagingResult<IWish["along"]> = alongOf(
      second,
      wish,
      mass.value.centre,
    );
    if (!along.success) return along;
    // One that states an attitude alone wants no place.
    if (along.value.length > 0)
      wishes.push({ second, along: along.value, statement: number, rank, weight: 1 });
  }
  return {
    success: true,
    value: wishes.sort(
      (a, b) => a.second - b.second || a.statement - b.statement,
    ),
  };

  /** Where the mass is when the root is shifted so far that the wish is met. */
  function wishedCentre(
    second: number,
    wish: IAutoMovieResolvedStatement,
  ): IAutoMovieStagingResult<IAutoMovieVector3> {
    const side: AutoMovieCompilerSide = sideAt(second);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: staging.bodies.keys(),
      second,
      side,
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodiesAt(second),
    );
    if (!mass.success) return mass;
    const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(
      timed,
      pieces,
      pose.value,
      second,
      wish,
      body,
    );
    if (!met.success) return met;
    const placeIn = ({ bodies }: IAutoMovieResolvedPose): IAutoMovieVector3 =>
      bodies.find((one) => one.body === body)!.root.position;
    return {
      success: true,
      value: AutoMovieGeometryVector3.add(
        mass.value.centre,
        AutoMovieGeometryVector3.subtract(
          placeIn(met.value),
          placeIn(pose.value),
        ),
      ),
    };
  }

  /** Along which directions a wish holds the mass, and where. */
  function alongOf(
    second: number,
    { statement, frames }: IAutoMovieResolvedStatement,
    centre: IAutoMovieVector3,
  ): IAutoMovieStagingResult<IWish["along"]> {
    const hold = statement.type === "goal" && statement.aim.type === "frame"
      ? (statement.aim.hold ?? {})
      : {};
    const isOpen: readonly boolean[] = (["x", "y", "z"] as const).map(
      (name) => hold[name]?.type === "open",
    );
    if (!isOpen.includes(true))
      return { success: true, value: massAlong(centre) };
    const target: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frames[0]!],
      second,
      sideAt(second),
    );
    if (!target.success) return target;
    return {
      success: true,
      value: massAlong(centre, {
        rotation: target.value[0]!.at.rotation,
        isOpen,
      }),
    };
  }

  function sideAt(second: number): AutoMovieCompilerSide {
    return second === schedule.seconds[0] ? "right" : "left";
  }
}

type IWish = AutoMovieKinematicsMassMovement.IWish;
