import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootOffsetBody } from "./IHumanFootOffsetBody";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";

/**
 * The toe flexion that keeps a turned foot's toe tip on a level support, as the
 * toes stay flat on the ground while the heel rises about the forefoot (Perry
 * and Burnfield, Gait Analysis, 2nd ed., terminal stance, the forefoot rocker).
 *
 * The toes turn about one axis of the foot (`HUMAN_FOOT_OFFSET_FLEXION`), so the
 * tip's height is a sinusoid `c + a cos θ + b sin θ` of the flexion: three reads
 * give it and the support's height is met in closed form. Of the two angles that
 * meet it, the one nearer `near` is taken; a support the tip cannot meet takes
 * the nearest height, and toes that do not carry the tip keep `near`.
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
  const tip: (toes?: number) => IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "toe",
  );
  const DEG: number = AutoMovieCoreQuaternion.DEG2RAD;
  return (rotation, ankle, ground, near) => {
    const height = (toes: number): number =>
      ankle.y + AutoMovieCoreQuaternion.rotateVector(rotation, tip(toes)).y;
    const zero: number = height(0);
    const half: number = height(180);
    const c: number = (zero + half) / 2;
    const a: number = (zero - half) / 2;
    const b: number = height(90) - c;
    const radius: number = Math.hypot(a, b);
    if (radius === 0) return near;
    const phase: number = Math.atan2(b, a);
    const spread: number = Math.acos(Math.min(1, Math.max(-1, (ground - c) / radius)));
    const closest = (angle: number): number =>
      angle / DEG + 360 * Math.round((near - angle / DEG) / 360);
    const one: number = closest(phase + spread);
    const two: number = closest(phase - spread);
    return Math.abs(one - near) <= Math.abs(two - near) ? one : two;
  };
}
