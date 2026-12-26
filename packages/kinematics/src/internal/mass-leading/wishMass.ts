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
 * says where the mass has to be then. When both ask at one second, the explicit mass wish
 * decides its stated directions. A contact alone gives no pose for the directions left open.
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
  const coveredAt = (second: number): readonly IAutoMovieVector3[] =>
    wishes
      .filter((one) => one.second === second)
      .flatMap(({ along }) => along.map(({ direction }) => direction));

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
      if (along.value.length === 0) continue;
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
    const covered: readonly IAutoMovieVector3[] = coveredAt(second);
    if (covered.length > 0) {
      // The contact solve also places the root when a mass goal opens it. Only a
      // separate pose request can make that placement a target for the free axes.
      const other: readonly number[] = statements.filter((number) =>
        !wishes.some((wish) => wish.second === second && wish.statement === number) &&
        timed.reads.statements[number]!.may.some((one) => one.body === body),
      );
      if (other.length > 0 && other.every((number) =>
        staging.statements[number]!.statement.type === "relation",
      )) continue;
    }
    const open: readonly IAutoMovieVector3[] = openDirections(covered);
    if (open.length === 0) continue;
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
      along: open.map((direction) => ({
        direction,
        place: AutoMovieGeometryVector3.dot(direction, mass.value.centre),
      })),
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
    if (second <= until || !isInside(second)) continue;
    const basis: IAutoMovieVector3[] = [...basisOf(coveredAt(second))];
    if (basis.length >= 3) continue;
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
    const fresh: IWish["along"][number][] = [];
    for (const { direction } of along.value) {
      const unit: IAutoMovieVector3 | null = orthogonalUnit(direction, basis);
      if (unit === null) continue;
      basis.push(unit);
      fresh.push({
        direction: unit,
        place: AutoMovieGeometryVector3.dot(unit, mass.value.centre),
      });
    }
    // One that states an attitude alone or only repeats covered directions wants nothing new.
    if (fresh.length > 0)
      wishes.push({ second, along: fresh, statement: number, rank, weight: 1 });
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

const WORLD_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Norm below which a unit direction is linearly dependent on already-wished directions. */
const DEPENDENT: number = 1e-6;

/** Orthonormal basis of directions already constrained by earlier wishes at one second. */
function basisOf(
  directions: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const basis: IAutoMovieVector3[] = [];
  for (const direction of directions) {
    const unit: IAutoMovieVector3 | null = orthogonalUnit(direction, basis);
    if (unit !== null) {
      basis.push(unit);
      if (basis.length === 3) break;
    }
  }
  return basis;
}

/** Unit component of `vector` orthogonal to `basis`, or `null` when it lies in their span. */
function orthogonalUnit(
  vector: IAutoMovieVector3,
  basis: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | null {
  let rest: IAutoMovieVector3 = vector;
  for (const axis of basis) {
    rest = AutoMovieGeometryVector3.addScaled(
      rest,
      axis,
      -AutoMovieGeometryVector3.dot(rest, axis),
    );
  }
  const size: number = AutoMovieGeometryVector3.length(rest);
  return size > DEPENDENT ? AutoMovieGeometryVector3.scale(rest, 1 / size) : null;
}

/** Orthonormal complement of `covered` in 3D, selecting the best-conditioned world axes first. */
function openDirections(
  covered: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  if (covered.length === 0) return WORLD_AXES;
  const basis: IAutoMovieVector3[] = [...basisOf(covered)];
  if (basis.length >= 3) return [];
  const open: IAutoMovieVector3[] = [];
  while (basis.length < 3) {
    let best: IAutoMovieVector3 | null = null;
    let bestSize: number = DEPENDENT;
    for (const axis of WORLD_AXES) {
      let rest: IAutoMovieVector3 = axis;
      for (const unit of basis) {
        rest = AutoMovieGeometryVector3.addScaled(
          rest,
          unit,
          -AutoMovieGeometryVector3.dot(rest, unit),
        );
      }
      const size: number = AutoMovieGeometryVector3.length(rest);
      if (size > bestSize) {
        bestSize = size;
        best = AutoMovieGeometryVector3.scale(rest, 1 / size);
      }
    }
    if (best === null) break;
    basis.push(best);
    open.push(best);
  }
  return open;
}
