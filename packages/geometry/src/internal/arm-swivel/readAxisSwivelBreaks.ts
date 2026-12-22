import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { GIMBAL_COSINE_EPSILON } from "../kinematics/joint-rotation/GIMBAL_COSINE_EPSILON";
import type { ISwivelJointRead } from "../kinematics/swivel-readings/ISwivelJointRead";
import { DEG2RAD } from "../rotation/quaternion";
import { combinedSinusoids } from "../swivel-arcs/combinedSinusoids";
import { sinusoidRoots } from "../swivel-arcs/sinusoidRoots";
import type { ISwivelBreak } from "./ISwivelBreak";

/**
 * Read the swivels where one decomposed angle may pass given rig angles,
 * degrees.
 *
 * The middle angle's sine and an outer angle's direction are sinusoids of the
 * swivel. Both charts of a rotation share the roots, since they differ by a
 * half turn of the outer angles and a mirrored middle angle. An outer angle
 * whose middle angle stays at a right angle all turn has no direction, which
 * leaves the whole turn undecided.
 */
export function readAxisSwivelBreaks(
  read: ISwivelJointRead,
  angles: readonly number[],
): ISwivelBreak[] {
  if (
    read.type === "outer" &&
    Math.hypot(read.x.a, read.x.b, read.x.c, read.y.a, read.y.b, read.y.c) <=
      GIMBAL_COSINE_EPSILON
  )
    return [{ from: 0, to: 360, bound: null }];
  return angles
    .map((angle): IAutoMovieSwivelArcs.ISinusoid => {
      const sine: number = Math.sin(angle * DEG2RAD);
      return read.type === "middle"
        ? { ...read.sine, a: read.sine.a - sine }
        : combinedSinusoids(
            read.y,
            Math.cos(angle * DEG2RAD),
            read.x,
            -read.turn * sine,
          );
    })
    .flatMap(sinusoidRoots)
    .map((at): ISwivelBreak => ({ from: at, to: at, bound: 0 }));
}
