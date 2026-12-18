import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";

/** The toes' flexion axis in the foot's frame (`HUMAN_FOOT_OFFSET_FLEXION`). */
const AXIS: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };

/** The world's up, the support's normal. */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The toe flexion that keeps a turned foot's toe tip on a level support, as the
 * toes stay flat on the ground while the heel rises about the forefoot (Perry
 * and Burnfield, Gait Analysis, 2nd ed., terminal stance, the forefoot rocker).
 *
 * The tip turns with the toes about one axis through the toe joint, so the
 * flexion that sets it at the support's height is the circle-and-plane
 * subproblem `hᵀ rot(k, θ) p = d`: `sp_4` of `rpiRobotics/ik-geo` at a3a1675e1f,
 * `matlab/+subproblem/sp_4.m` (Elias and Wen, IK-Geo, arXiv:2211.05737,
 * subproblem 4), with `h` the support's normal, `k` the toes' world axis, `p`
 * the tip from the joint and `d` the tip's height above the joint. Of its two
 * solutions the one nearer `near` is taken; its least-squares solution stands
 * for a support the tip cannot meet. Toes that do not carry the tip keep `near`.
 *
 * @param body The body that owns the foot.
 * @param side The foot.
 * @returns The reader of the flexion, degrees, positive lifting the toes, for
 *   the foot's world rotation, its ankle, the support's height and the flexion
 *   to stay near.
 */
export function prepareHumanToeGrounded(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
): (
  rotation: IAutoMovieQuaternion,
  ankle: IAutoMovieVector3,
  ground: number,
  near: number,
) => number {
  const carried: boolean =
    body.surfaces.sockets[side === "left" ? "toeLeft" : "toeRight"].bone ===
    `${side}Toes`;
  const joint: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "mtp")();
  const tip: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    prepareHumanFootOffset(body, side, "toe")(0),
    joint,
  );
  const DEG: number = AutoMovieCoreQuaternion.DEG2RAD;
  return (rotation, ankle, ground, near) => {
    if (!carried) return near;
    const k: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, AXIS);
    const p: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(rotation, tip);
    const d: number =
      ground - ankle.y - AutoMovieCoreQuaternion.rotateVector(rotation, joint).y;
    // sp_4: A_1 = [k × p, -k × (k × p)], A = hᵀ A_1, b = d - hᵀ k (kᵀ p).
    const sine: IAutoMovieVector3 = AutoMovieCoreVector3.cross(k, p);
    const cosine: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.cross(k, sine),
      -1,
    );
    const a1: number = AutoMovieCoreVector3.dot(UP, sine);
    const a2: number = AutoMovieCoreVector3.dot(UP, cosine);
    const b: number =
      d - AutoMovieCoreVector3.dot(UP, k) * AutoMovieCoreVector3.dot(k, p);
    const square: number = a1 * a1 + a2 * a2;
    if (square === 0) return near;
    // x_ls = A_1ᵀ h b, the least-squares (sin, cos) up to |A|².
    const s: number = a1 * b;
    const c: number = a2 * b;
    const closest = (angle: number): number =>
      angle / DEG + 360 * Math.round((near - angle / DEG) / 360);
    if (square <= b * b) return closest(Math.atan2(s, c));
    const xi: number = Math.sqrt(square - b * b);
    const one: number = closest(Math.atan2(s + xi * a2, c - xi * a1));
    const two: number = closest(Math.atan2(s - xi * a2, c + xi * a1));
    return Math.abs(one - near) <= Math.abs(two - near) ? one : two;
  };
}
