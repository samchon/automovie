import type { IAutoMovieProjectile } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";
import type { IStagedRound } from "./IStagedRound";
import type { IStagedRoundLookup } from "./IStagedRoundLookup";
import type { IStagedRoundShape } from "./IStagedRoundShape";
import { SCENE_FLIGHT } from "./SCENE_FLIGHT";
import { prepareStagedRoundLookup } from "./prepareStagedRoundLookup";
import { stagedRound } from "./stagedRound";

/**
 * Bind a loose staged sphere and the fixed round props it may contact.
 */
export function ballisticPrepareSceneFlight(input: AutoMovieEngineMotionBallistic.ISceneFlightInput): AutoMovieEngineMotionBallistic.ISceneFlight {
  const { interval }: AutoMovieEngineMotionBallistic.ISceneFlightInput = input;
  const duration: number = interval.end - interval.start;
  // The flight integrates over a bounded forward interval.
  if (duration <= 0 || duration === Infinity)
    throw new RangeError("Ball flight requires a finite forward film interval.");
  const lookup: IStagedRoundLookup = prepareStagedRoundLookup(input);
  const launch: IStagedRoundShape = stagedRound(lookup, input.prop, true);
  const colliders: Map<string, IStagedRound> = new Map();
  for (const id of input.colliders) {
    if (id === input.prop || colliders.has(id))
      throw new TypeError("Ball flight requires distinct staged collider ids.");
    const { shape, pose }: IStagedRoundShape = stagedRound(lookup, id, false);
    colliders.set(id, {
      centre: pose.position,
      radius: shape.radius,
      collider: AutoMovieEnginePhysicalProjectile.shapeCollider(
        id,
        shape,
        pose,
      ),
    });
  }
  const drag: IAutoMovieProjectile.IDrag | undefined =
    launch.model.body?.drag === undefined
      ? undefined
      : { ...launch.model.body.drag, mass: launch.model.body.mass };
  return Object.freeze<AutoMovieEngineMotionBallistic.ISceneFlight>(
    Object.defineProperty(
      {
        interval: Object.freeze({ ...interval }),
      },
      SCENE_FLIGHT,
      {
        value: {
          projectile: {
            origin: launch.pose.position,
            velocity: { ...input.velocity },
            gravity: { ...input.gravity },
            attitude: { kind: "fixed", rotation: launch.pose.rotation },
            ...(drag === undefined ? {} : { drag }),
          },
          radius: launch.shape.radius,
          duration,
          colliders,
        },
      },
    ) as AutoMovieEngineMotionBallistic.ISceneFlight,
  );
}
