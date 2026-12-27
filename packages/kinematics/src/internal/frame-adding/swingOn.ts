import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMovedFrame } from "./IMovedFrame";

/**
 * Give an addition by which a frame swings on the speed that the frame has just before.
 *
 * Its curves are those of a speed of 1 in each axis. The speed is read once from the movement
 * below, as seen from the frame whose axes state the direction, so what carries both
 * is no part of it.
 *
 * @param pieces The movement with every correction and without any addition on a frame.
 * @param second The second just before which the speed counts.
 * @returns The target with its own curves, or `null` where the frame rests or its speed is not
 *   known. Both are told, and the addition leaves the frame where it is.
 */
export function swingOn<
  Part extends IMovedFrame.ITarget & {
    readonly frame: IAutoMovieResolvedFrame;
    readonly axes: IAutoMovieResolvedFrame;
  },
>(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  part: Part,
  second: number,
): Part | null {
  const { staging, schedule: { seconds }, passes } = timed;
  const { statement, target, interval: { end } } = part;
  const tell = (finding: Parameters<typeof placeFinding>[2]): void =>
    passes.tell(placeFinding(staging, statement, finding));
  const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [part.frame, part.axes],
    second,
    "left",
  );
  if (!read.success) {
    read.errors.forEach(tell);
    return null;
  }
  const [frame, axes] = read.value as readonly [IMoving, IMoving];
  const linear: Float64Array = relativeMotion(axes, frame).place.rates;
  const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(axes.at.rotation),
    AutoMovieGeometryVector3.subtract(
      frame.velocity.angular,
      axes.velocity.angular,
    ),
  );
  const [move, turn]: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve] = [
    scaleAxes(part.move, linear),
    scaleAxes(part.turn, [x, y, z]),
  ];
  if (
    ![move, turn].some(({ coefficients }) =>
      coefficients.some((one) => one !== 0),
    )
  ) {
    if (second <= end)
      tell(stagingFinding({
        kind: "conflict", severity: "warning", segments: ["on", target], value: 0,
        expected: "A frame that moves along a stated axis just before the swing starts",
        reason: "Seen from the frame that states the axes, this one rests along them just before the start, so it has no speed to swing on with.",
        fix: "Start the swing where the frame moves, name another frame for the axes, or state its start as speed.",
      }));
    return null;
  }
  // An end of the film cuts nothing off that anyone sees.
  if (end < seconds[1]!) {
    const { distance, angle } = staging.staging.tolerance;
    for (
      const [curve, least, unit] of
      [
        [move, distance, "m"],
        [turn, angle, "degrees"],
      ] as const
    ) {
      const value: Float64Array = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        curve,
        end,
        "left",
        value,
      );
      const size: number = Math.sqrt(
        value[0]! * value[0]! + value[1]! * value[1]! + value[2]! * value[2]!,
      );
      if (size > least)
        tell(stagingFinding({
          kind: "conflict", severity: "warning", segments: ["on", target], value: size,
          expected: "A ramp above 0, or a swing that has died away where the addition ends",
          reason: `Without a ramp the frame jumps by ${size} ${unit} where the addition ends.`,
          fix: "State a ramp, or let the addition last longer.",
        }));
    }
  }
  return { ...part, move, turn };
}

/** Multiply each axis of a curve of three numbers by a factor of its own. */
function scaleAxes(
  curve: IAutoMovieStagedCurve,
  factors: ArrayLike<number>,
): IAutoMovieStagedCurve {
  return {
    ...curve,
    coefficients: curve.coefficients.map(
      (one, index) => one * factors[Math.floor(index / 4) % 3]!,
    ),
  };
}
