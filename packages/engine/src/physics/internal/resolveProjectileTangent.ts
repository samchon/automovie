import type {
  IAutoMovieProjectileContinue,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/** Tangential velocity lost at contact and the ball's outgoing spin. */
interface IProjectileTangentResponse {
  readonly loss: IAutoMovieVector3;
  readonly spin: IAutoMovieVector3 | undefined;
}

const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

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
  const spin: IAutoMovieVector3 = ball?.spin ?? STILL;
  const slide: IAutoMovieVector3 =
    ball === undefined
      ? across
      : AutoMovieEngineVector3.addScaled(
          across,
          AutoMovieEngineVector3.cross(spin, normal),
          -ball.radius,
        );
  const speed: number = AutoMovieEngineVector3.length(slide);
  if (speed === 0 || frictionLimit === 0)
    return {
      loss: STILL,
      spin: ball === undefined ? undefined : AutoMovieEngineVector3.copy(spin),
    };
  const stop: number =
    ball === undefined ? speed : speed / (1 + 1 / ball.gyration);
  const impulse: number = Math.min(frictionLimit, stop);
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    slide,
    1 / speed,
  );
  return {
    loss: AutoMovieEngineVector3.scale(along, impulse),
    spin:
      ball === undefined
        ? undefined
        : AutoMovieEngineVector3.addScaled(
            spin,
            AutoMovieEngineVector3.cross(normal, along),
            impulse / (ball.gyration * ball.radius),
          ),
  };
}
