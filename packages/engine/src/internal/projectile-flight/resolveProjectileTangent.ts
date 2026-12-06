import type { IAutoMovieVector3, IAutoMovieProjectileContinue } from "@automovie/interface";
import { addScaled } from "../vectors/vector3";
import { copy } from "../vectors/vector3";
import { cross } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { scale } from "../vectors/vector3";
import type { IProjectileTangentResponse } from "./IProjectileTangentResponse";
import { PROJECTILE_TANGENT_STILL } from "./PROJECTILE_TANGENT_STILL";

/**
 * Resolve the Coulomb impulse on the relative tangential velocity.
 *
 * Biber, Champneys and Szalai (2023), §2, doi:10.1093/imamat/hxad020,
 * relates the ball's slip to translation and spin. Limit the tangential
 * impulse per unit mass to the lesser of the Coulomb bound and the impulse
 * that stops slip, as in Brach, Mechanical Impact Dynamics (1991), ch. 4.
 */
export function resolveProjectileTangent(
  across: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  frictionLimit: number,
  ball: IAutoMovieProjectileContinue.IBall | undefined,
): IProjectileTangentResponse {
  const spin: IAutoMovieVector3 = ball?.spin ?? PROJECTILE_TANGENT_STILL;
  const slide: IAutoMovieVector3 =
    ball === undefined
      ? across
      : addScaled(
          across,
          cross(spin, normal),
          -ball.radius,
        );
  const speed: number = length(slide);
  if (speed === 0 || frictionLimit === 0)
    return {
      loss: PROJECTILE_TANGENT_STILL,
      spin: ball === undefined ? undefined : copy(spin),
    };
  const stop: number =
    ball === undefined ? speed : speed / (1 + 1 / ball.gyration);
  const impulse: number = Math.min(frictionLimit, stop);
  const along: IAutoMovieVector3 = scale(
    slide,
    1 / speed,
  );
  return {
    loss: scale(along, impulse),
    spin:
      ball === undefined
        ? undefined
        : addScaled(
            spin,
            cross(normal, along),
            impulse / (ball.gyration * ball.radius),
          ),
  };
}
