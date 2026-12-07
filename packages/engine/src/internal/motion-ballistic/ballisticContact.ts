import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
} from "@automovie/interface";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { ISceneFlightData } from "./ISceneFlightData";
import type { IStagedRound } from "./IStagedRound";
import { SCENE_FLIGHT } from "./SCENE_FLIGHT";
import { firstSceneContact } from "./firstSceneContact";

export function ballisticContact(
  input: IAutoMovieProjectile | AutoMovieEngineMotionBallistic.ISceneFlight,
  colliders: readonly (string | IAutoMovieProjectileFirstContact.ICollider)[],
  span: IAutoMovieProjectileFirstContact.ISpan,
  options: Pick<IAutoMovieProjectileFirstContact.IOptions, "thickness">,
): AutoMovieEngineMotionBallistic.ISceneHit | null {
  const flight: AutoMovieEngineMotionBallistic.ISceneFlight = input as AutoMovieEngineMotionBallistic.ISceneFlight;
  const data: ISceneFlightData | undefined =
    input !== null &&
    typeof input === "object" &&
    Object.prototype.hasOwnProperty.call(input, SCENE_FLIGHT)
      ? (input as Partial<AutoMovieEngineMotionBallistic.ISceneFlight>)[
          SCENE_FLIGHT
        ]
      : undefined;
  if (data === undefined)
    throw new TypeError(
      "Ball contact requires a scene-bound prop flight and colliders.",
    );
  const selected: IAutoMovieProjectileFirstContact.ICollider[] = colliders.map(
    (id): IAutoMovieProjectileFirstContact.ICollider => {
      const round: IStagedRound | undefined = data.colliders.get(id as string);
      if (round === undefined)
        throw new TypeError("Ball contact requires colliders bound to this flight.");
      return round.collider;
    },
  );
  if (new Set(selected).size !== selected.length)
    throw new TypeError("Ball contact requires distinct collider ids.");
  return firstSceneContact(flight, data, selected, span, options.thickness);
}
