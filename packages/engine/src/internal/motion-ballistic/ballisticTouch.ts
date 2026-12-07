import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { ISceneFlightData } from "./ISceneFlightData";
import { SCENE_FLIGHT } from "./SCENE_FLIGHT";
import type { IStagedRound } from "./IStagedRound";
import { firstSceneContact } from "./firstSceneContact";

export function ballisticTouch(
  input: AutoMovieEngineMotionBallistic.ITouch | AutoMovieEngineMotionBallistic.ISceneFlight,
  id: (string) | undefined,
  span: (IAutoMovieProjectileFirstContact.ISpan) | undefined,
): AutoMovieEngineMotionBallistic.ISceneHit | number | null {
  const flight: AutoMovieEngineMotionBallistic.ISceneFlight = input as AutoMovieEngineMotionBallistic.ISceneFlight;
  const data: ISceneFlightData | undefined =
    input !== null &&
    typeof input === "object" &&
    Object.prototype.hasOwnProperty.call(input, SCENE_FLIGHT)
      ? (input as Partial<AutoMovieEngineMotionBallistic.ISceneFlight>)[
          SCENE_FLIGHT
        ]
      : undefined;
  const round: IStagedRound | undefined =
    id === undefined ? undefined : data?.colliders.get(id);
  if (data === undefined || round === undefined || span === undefined)
    throw new TypeError("Ball touch requires a scene-bound prop collider.");
  if (data.projectile.drag !== undefined)
    throw new RangeError(
      "Ball touch requires drag-free flight. Use contact for a drag sweep.",
    );
  return firstSceneContact(
    flight,
    data,
    [round.collider],
    span,
    round.radius,
  );
}
