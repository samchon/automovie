import type {
  IAutoMovieHit,
  IAutoMovieMotionInterval,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileState,
} from "@automovie/interface";

import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { AutoMovieCorePhysicalProjectile } from "../../physics/dynamics/AutoMovieCorePhysicalProjectile";
import type { ISceneHitData } from "./ISceneHitData";
import { SCENE_HIT } from "./SCENE_HIT";
import { SCENE_REBOUND } from "./SCENE_REBOUND";

export function ballisticRebound(
  input: IAutoMovieProjectile | AutoMovieCoreMotionBallistic.ISceneFlight,
  hit: IAutoMovieHit,
  outcome: IAutoMovieProjectileContinue.IOutcome,
): AutoMovieCoreMotionBallistic.ISceneRebound | IAutoMovieProjectileContinue.ISegment {
  const flight: AutoMovieCoreMotionBallistic.ISceneFlight = input as AutoMovieCoreMotionBallistic.ISceneFlight;
  const data: ISceneHitData | undefined =
    hit !== null &&
    typeof hit === "object" &&
    Object.prototype.hasOwnProperty.call(hit, SCENE_HIT)
      ? (hit as Partial<AutoMovieCoreMotionBallistic.ISceneHit>)[SCENE_HIT]
      : undefined;
  if (data === undefined || data.flight !== flight)
    throw new TypeError("Ball rebound requires a scene-bound contact witness.");
  const placed: IAutoMovieProjectileContinue.IOutcome =
    outcome.kind === "bounce"
      ? { ...outcome, surface: { x: 0, y: 0, z: 0 } }
      : outcome;
  const segment: IAutoMovieProjectileContinue.ISegment =
    AutoMovieCorePhysicalProjectile.prepareContinueFlight(
      data.projectile,
      placed,
    )(hit);
  const { start }: Readonly<IAutoMovieMotionInterval> = flight.interval;
  const { duration }: ISceneHitData = data;
  const reboundStart: number = start + segment.start;
  const reader: (t: number) => IAutoMovieProjectileState =
    AutoMovieCorePhysicalProjectile.prepareContinued(segment, duration);
  return Object.freeze<AutoMovieCoreMotionBallistic.ISceneRebound>(
    Object.defineProperty(
      {
        kind: segment.kind,
        start: reboundStart,
      },
      SCENE_REBOUND,
      {
        value: (t: number): IAutoMovieProjectileState => {
          const second: number =
            t <= reboundStart ? segment.start : Math.min(duration, t - start);
          const state: IAutoMovieProjectileState = reader(second);
          return {
            position: { ...state.position },
            velocity: { ...state.velocity },
            ...(state.rotation === undefined
              ? {}
              : { rotation: { ...state.rotation } }),
          };
        },
      },
    ) as AutoMovieCoreMotionBallistic.ISceneRebound,
  );
}
