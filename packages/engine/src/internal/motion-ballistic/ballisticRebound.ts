import type { IAutoMovieProjectile, IAutoMovieHit, IAutoMovieProjectileContinue, IAutoMovieMotionInterval, IAutoMovieProjectileState } from "@automovie/interface";
import { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { ISceneHitData } from "./ISceneHitData";
import { sceneHits } from "./sceneHits";
import { SCENE_REBOUND } from "./SCENE_REBOUND";
import { sceneRebounds } from "./sceneRebounds";

export function ballisticRebound(
  input: IAutoMovieProjectile | AutoMovieEngineMotionBallistic.ISceneFlight,
  hit: IAutoMovieHit,
  outcome: IAutoMovieProjectileContinue.IOutcome,
): AutoMovieEngineMotionBallistic.ISceneRebound | IAutoMovieProjectileContinue.ISegment {
  const flight: AutoMovieEngineMotionBallistic.ISceneFlight = input as AutoMovieEngineMotionBallistic.ISceneFlight;
  const data: ISceneHitData | undefined = sceneHits.get(hit);
  if (data === undefined || data.flight !== flight)
    throw new TypeError("Ball rebound requires a scene-bound contact witness.");
  const placed: IAutoMovieProjectileContinue.IOutcome =
    outcome.kind === "bounce"
      ? { ...outcome, surface: { x: 0, y: 0, z: 0 } }
      : outcome;
  const segment: IAutoMovieProjectileContinue.ISegment =
    AutoMovieEnginePhysicalProjectile.prepareContinueFlight(
      data.projectile,
      placed,
    )(hit);
  const { start }: Readonly<IAutoMovieMotionInterval> = flight.interval;
  const { duration }: ISceneHitData = data;
  const reboundStart: number = start + segment.start;
  const reader: (t: number) => IAutoMovieProjectileState =
    AutoMovieEnginePhysicalProjectile.prepareContinued(segment, duration);
  const result: AutoMovieEngineMotionBallistic.ISceneRebound = Object.freeze<AutoMovieEngineMotionBallistic.ISceneRebound>({
    [SCENE_REBOUND]: true,
    kind: segment.kind,
    start: reboundStart,
  });
  sceneRebounds.set(result, (t): IAutoMovieProjectileState => {
    const second: number =
      t <= reboundStart ? segment.start : Math.min(duration, t - start);
    const state: IAutoMovieProjectileState = reader(second);
    return {
      position: { ...state.position },
      velocity: { ...state.velocity },
      ...(state.rotation === undefined ? {} : { rotation: { ...state.rotation } }),
    };
  });
  return result;
}
