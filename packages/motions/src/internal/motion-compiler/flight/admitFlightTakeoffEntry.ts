import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanEntryBase } from "../../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../../action-entry/admitHumanEntryPlanted";
import { readHumanEntrySupport } from "../../action-entry/readHumanEntrySupport";
import { fixedFlightSurface } from "../../flight/fixedFlightSurface";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { isLevelFlightSupport } from "../../jump/isLevelFlightSupport";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";

type Support =
  | IAutoMovieMotionHumanContactWindowGround
  | IAutoMovieMotionHumanContactWindowPropSupport;

/**
 * Admit the stance a two-foot push starts from: standing on both feet, each
 * flat on a stationary level support under its ball, with nothing carrying the
 * body beneath and no motion left in it.
 *
 * The push lowers from rest along a stationary-start quintic (AutoMovie
 * eb9a001c, compose/airborne), so an entry still moving is admitted only while
 * its rate would carry the root less than the film's refinement
 * (`AutoMovieCoreFilmTolerance.REFINEMENT`) and turn it less than
 * `REFINEMENT_ANGLE` over the push, such as a settled stand's round-off.
 *
 * @param context The performer.
 * @param seconds The push's length.
 * @param start The push's start, action seconds, for the findings.
 * @returns Each foot's support, or the first finding.
 */
export function admitFlightTakeoffEntry(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
  start: number,
): IAutoMovieResult<Record<AutoMovieHumanSide, Support>, IAutoMovieMotionError, null> {
  const filmTime: number = context.offset + start;
  const based = admitHumanEntryBase(context, ["standing"]);
  if (!based.success) return based;
  const planted = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const beneath: number = context.beneath?.length ?? 0;
  if (beneath !== 0)
    return refuseHumanMotion({
      kind: "base",
      axis: "beneath",
      value: beneath,
      feasible: { kind: "range", minimum: 0, maximum: 0, unit: "" },
      reason: `a two-foot push poses the body from its entered stance, but ${beneath} part${beneath === 1 ? "" : "s"} carry it beneath`,
      fix: "lay the take-off on the act's own base, with no part beneath it",
    }, filmTime);
  const linear: number = AutoMovieCoreVector3.length(context.entry.velocity.linear);
  const drift: number = AutoMovieCoreFilmTolerance.REFINEMENT / seconds;
  if (linear > drift)
    return refuseHumanMotion({
      kind: "base",
      axis: "entry.velocity.linear",
      value: linear,
      feasible: { kind: "range", minimum: 0, maximum: drift, unit: "m/s" },
      reason: `a two-foot push lowers from rest, but the entry moves the root at ${linear.toFixed(4)} m/s, past the ${drift.toFixed(4)} m/s that stays within ${1000 * AutoMovieCoreFilmTolerance.REFINEMENT} mm over the push`,
      fix: "enter the push from a still stance",
    }, filmTime, context.entry.posture.root);
  const angular: number = AutoMovieCoreVector3.length(context.entry.velocity.angular);
  const turn: number =
    (AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180 / seconds;
  if (angular > turn)
    return refuseHumanMotion({
      kind: "base",
      axis: "entry.velocity.angular",
      value: angular,
      feasible: { kind: "range", minimum: 0, maximum: turn, unit: "rad/s" },
      reason: `a two-foot push turns no body, but the entry turns the root at ${angular.toFixed(4)} rad/s, past the ${turn.toFixed(4)} rad/s that stays within ${AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE} degrees over the push`,
      fix: "enter the push from a stance that has stopped turning",
    }, filmTime, context.entry.posture.root);

  const supports: Partial<Record<AutoMovieHumanSide, Support>> = {};
  const planes: IAutoMovieResult<number, IAutoMovieMotionError, null>[] = [];
  for (const side of ["left", "right"] as const) {
    const flat: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet[side];
    const ball: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      flat.ankle,
      AutoMovieCoreQuaternion.rotateVector(
        flat.rotation,
        prepareHumanFootOffset(context.body, side, "ball")(),
      ),
    );
    const bearing = readHumanEntrySupport(context, `${side}Foot`)?.support;
    if (bearing?.kind !== "ground" && bearing?.kind !== "prop")
      return refuseHumanMotion({
        kind: "base",
        axis: `entry.${side}Foot.support`,
        value: bearing?.kind,
        feasible: { kind: "alternatives", values: ["ground", "prop"] },
        reason: `the ${side} foot must push off level ground or a fixed level prop`,
        fix: "stand both feet on level ground or a fixed level prop before the push",
      }, filmTime, ball);
    const plane: ReturnType<typeof fixedFlightSurface> = fixedFlightSurface(context, bearing);
    if (!plane.success) return withContactWarnings(plane, ...planes);
    planes.push(plane);
    const off: number = ball.y - plane.value;
    if (
      !isLevelFlightSupport({ position: ball, rotation: flat.rotation }) ||
      Math.abs(off) > AutoMovieCoreFilmTolerance.SITE
    )
      return withContactWarnings(refuseHumanMotion({
        kind: "base",
        axis: `entry.${side}Foot`,
        value: off,
        feasible: {
          kind: "range",
          minimum: -AutoMovieCoreFilmTolerance.SITE,
          maximum: AutoMovieCoreFilmTolerance.SITE,
          unit: "m",
        },
        reason: `the ${side} foot must start flat with its ball on the level support it bears on`,
        fix: "settle both feet flat on their support before the push",
      }, filmTime, ball), ...planes);
    supports[side] = bearing;
  }
  return withContactWarnings(
    {
      success: true,
      value: supports as Record<AutoMovieHumanSide, Support>,
    },
    ...planes,
  );
}
