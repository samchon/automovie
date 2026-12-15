import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { axisAngle } from "../rotation/quaternion/axisAngle";
import type { IGoal } from "./IGoal";
import type { ILink } from "./ILink";
import type { IReacher } from "./IReacher";
import type { ISegment } from "./ISegment";
import type { ISolve } from "./ISolve";
import { NONE } from "./NONE";
import { fromTo } from "./fromTo";

/**
 * Prepare the two-link closed form. The middle joint is placed by the law of
 * cosines in the bend plane, the first link turned onto it (and, before a
 * hinge, rolled so the hinge's axis stands normal to the plane), then the
 * second link turned onto the target, each held within its limit.
 */
export function prepareTwoBone(reacher: IReacher): ISolve {
  const first: ILink = reacher.links[0]!;
  const second: ILink = reacher.links[1]!;
  const firstSegment: ISegment = reacher.segments[0]!;
  const a: number = firstSegment.length;
  const b: number = reacher.segments[1]!.length;
  if (a <= NONE || b <= NONE)
    throw new RangeError(
      `A two-bone reach needs both links to have length, not ${a} and ${b} metres`,
    );
  const near: number = Math.abs(a - b);
  const far: number = reacher.total;
  const differenceSquared: number = (a - b) * far;
  const hinge: IAutoMovieVector3 | null =
    second.hinge === null
      ? null
      : AutoMovieCoreQuaternion.rotateVector(
          second.rest.rotation,
          second.hinge,
        );
  return (
    goal: IGoal,
    rotations: readonly IAutoMovieQuaternion[],
  ): IAutoMovieMotionChain.IReachResult => {
    const span: IAutoMovieMotionChain.ISpan = { near, far };
    const rootFrame: IAutoMovieRigidTransform = first.child(
      goal.parent,
      rotations[0]!,
    );
    const root: IAutoMovieVector3 = rootFrame.position;
    const tx: number = goal.target.x - root.x;
    const ty: number = goal.target.y - root.y;
    const tz: number = goal.target.z - root.z;
    const d: number = Math.hypot(tx, ty, tz);
    // Out of reach: the posture so far, never a chain laid straight or folded
    // toward a target it cannot meet.
    if (d > span.far + NONE || d < span.near - NONE || d <= NONE)
      return { ...reacher.unchanged(goal, [...rotations]), span };
    const invD: number = 1 / d;
    const ux: number = tx * invD;
    const uy: number = ty * invD;
    const uz: number = tz * invD;
    const firstOffset: IAutoMovieVector3 = firstSegment.offset(
      rootFrame.rotation,
    );
    const sx: number =
      goal.pole === undefined ? firstOffset.x : goal.pole.x - root.x;
    const sy: number =
      goal.pole === undefined ? firstOffset.y : goal.pole.y - root.y;
    const sz: number =
      goal.pole === undefined ? firstOffset.z : goal.pole.z - root.z;
    const sideDotU: number = sx * ux + sy * uy + sz * uz;
    const ax: number = sx - ux * sideDotU;
    const ay: number = sy - uy * sideDotU;
    const az: number = sz - uz * sideDotU;
    const acrossLength: number = Math.hypot(ax, ay, az);
    const sideLength: number = Math.hypot(sx, sy, sz);
    if (acrossLength <= 1e-9 * Math.max(1, sideLength))
      throw new RangeError(
        goal.pole === undefined
          ? "A two-bone reach of a straight chain along the line to its target needs a pole to name its bend plane"
          : "A two-bone reach's pole lies on the line from its root joint to its target",
      );
    const invAcross: number = 1 / acrossLength;
    const vx: number = ax * invAcross;
    const vy: number = ay * invAcross;
    const vz: number = az * invAcross;
    const cosine: number =
      d >= far - NONE
        ? 1
        : d <= near + NONE
          ? Math.sign(a - b)
          : Math.max(-1, Math.min(1, (differenceSquared / d + d) / (2 * a)));
    const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const aCos: number = a * cosine;
    const aSin: number = a * sine;
    const kneeOffset: IAutoMovieVector3 = {
      x: ux * aCos + vx * aSin,
      y: uy * aCos + vy * aSin,
      z: uz * aCos + vz * aSin,
    };
    // The bend plane's two normals, along which a hinge's axis may stand; one
    // trial of none without a hinge.
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const firstTurn: IAutoMovieQuaternion = fromTo(firstOffset, kneeOffset);
    const firstRotation: IAutoMovieQuaternion = first.spun(
      goal.parent,
      rotations[0]!,
      firstTurn,
    );
    const firstPlaced: IAutoMovieRigidTransform = first.child(
      goal.parent,
      firstRotation,
    );
    const trials: number = hinge === null ? 1 : 2;
    let best: IAutoMovieMotionChain.IReachResult | null = null;
    for (let signIndex: number = 0; signIndex < trials; ++signIndex) {
      const trial: IAutoMovieQuaternion[] = [firstRotation, rotations[1]!];
      let placedRoot: IAutoMovieRigidTransform = firstPlaced;
      if (hinge !== null) {
        const sign: number = signIndex === 0 ? 1 : -1;
        const wx: number = nx * sign;
        const wy: number = ny * sign;
        const wz: number = nz * sign;
        // Roll the first link about its own segment so the hinge's axis
        // stands along the wanted normal.
        const segOffset: IAutoMovieVector3 = firstSegment.offset(
          placedRoot.rotation,
        );
        const segLen: number = Math.hypot(
          segOffset.x,
          segOffset.y,
          segOffset.z,
        );
        const along: IAutoMovieVector3 =
          segLen > 0
            ? {
                x: segOffset.x / segLen,
                y: segOffset.y / segLen,
                z: segOffset.z / segLen,
              }
            : { x: 0, y: 0, z: 0 };
        const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          placedRoot.rotation,
          hinge,
        );
        const axisDotAlong: number =
          axis.x * along.x + axis.y * along.y + axis.z * along.z;
        const fx: number = axis.x - along.x * axisDotAlong;
        const fy: number = axis.y - along.y * axisDotAlong;
        const fz: number = axis.z - along.z * axisDotAlong;
        if (Math.hypot(fx, fy, fz) > NONE) {
          const cx: number = fy * wz - fz * wy;
          const cy: number = fz * wx - fx * wz;
          const cz: number = fx * wy - fy * wx;
          const degrees: number =
            (Math.atan2(
              cx * along.x + cy * along.y + cz * along.z,
              fx * wx + fy * wy + fz * wz,
            ) *
              180) /
            Math.PI;
          trial[0] = first.spun(
            goal.parent,
            trial[0]!,
            axisAngle(along, degrees),
          );
          placedRoot = first.child(goal.parent, trial[0]!);
        }
      }
      // The second link onto the target from where the middle joint now is.
      const middle: IAutoMovieRigidTransform = second.child(
        placedRoot,
        trial[1]!,
      );
      const toX: number = goal.target.x - middle.position.x;
      const toY: number = goal.target.y - middle.position.y;
      const toZ: number = goal.target.z - middle.position.z;
      if (Math.hypot(toX, toY, toZ) > NONE)
        trial[1] = second.spun(
          placedRoot,
          trial[1]!,
          fromTo(reacher.tipOffset(middle.rotation), {
            x: toX,
            y: toY,
            z: toZ,
          }),
        );
      const result: IAutoMovieMotionChain.IReachResult = {
        ...reacher.unchanged(goal, trial),
        span,
      };
      if (best === null || result.residual < best.residual) best = result;
    }
    return best!;
  };
}
