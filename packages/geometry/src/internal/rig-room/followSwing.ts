import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IRigFollow } from "./IRigFollow";
import type { IRigRow } from "./IRigRow";
import type { ISwungAxis } from "./ISwungAxis";
import { ballOf } from "./ballOf";
import { readRigRow } from "./readRigRow";
import { swingAxis } from "./swingAxis";
import { swungAngle } from "./swungAngle";

/**
 * Value of a coordinate that follows how far a ball has swung away from a direction.
 *
 * Where the axis lies in that direction, or against it, every step changes the angle by the
 * whole length of its way, so no slope by one leader alone exists. There the slopes are those
 * along the step that the caller wants to take, and 0 without one.
 *
 * @param step Change of both values of the swing that is wanted, in any length.
 */
export function followSwing(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  { ball, from, rows }: IAutoMovieResolvedRig.ISwing,
  x: number,
  y: number,
  step: readonly [x: number, y: number],
): IRigFollow {
  const { direction, byX, byY }: ISwungAxis = swingAxis(
    ballOf(rig, ball),
    x,
    y,
  );
  const { angle, sine } = swungAngle(from, direction);
  const { value, falling, growing }: IRigRow = readRigRow(rows, 2, angle, 1);
  if (sine < ROUNDING) {
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(byX, step[0]),
      byY,
      step[1],
    );
    const length: number = hypotBinary64(way.x, way.y, way.z);
    const slope: number = AutoMovieGeometryVector3.dot(from, direction) > 0 ? growing : -falling;
    const along = (
      leader: number,
      by: IAutoMovieVector3,
    ): IRigFollow.ISlope => {
      const change: number = length === 0
        ? 0
        : (slope * AutoMovieGeometryVector3.dot(by, way)) / length;
      return { leader, falling: change, growing: change };
    };
    return { value, slopes: [along(ball, byX), along(ball + 1, byY)] };
  }
  const by = (leader: number, change: IAutoMovieVector3): IRigFollow.ISlope => {
    /** Degrees of the angle for one degree of the leader. */
    const opens: number = -AutoMovieGeometryVector3.dot(from, change) / sine;
    return {
      leader,
      falling: opens * (opens > 0 ? falling : growing),
      growing: opens * (opens > 0 ? growing : falling),
    };
  };
  return { value, slopes: [by(ball, byX), by(ball + 1, byY)] };
}

/** Sine below which two directions are one or opposite, as rounding. */
const ROUNDING: number = 1e-12;
