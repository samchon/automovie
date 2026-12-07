import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanFramePrepared,
} from "../../stair-contact/IHumanFramePrepared";

/**
 * A folded leg's goal, of its ankle's and knee's places on the floor, at the
 * floor's frame, the leg's foot and lower leg as its joints hold them and the
 * ratio folded.
 */
export function prepareLeg(
  ankle: IAutoMovieVector3,
  knee: IAutoMovieVector3,
): (
  floor: IHumanFramePrepared,
  foot: IAutoMovieResolvedBone,
  lower: IAutoMovieResolvedBone,
  ratio: number,
) => IAutoMovieHumanLimbGoal {
  return (
    floor: IHumanFramePrepared,
    foot: IAutoMovieResolvedBone,
    lower: IAutoMovieResolvedBone,
    ratio: number,
  ): IAutoMovieHumanLimbGoal => ({
    point: AutoMovieEngineVector3.prepareLerp(
      foot.worldPosition,
      floor.point(ankle),
    )(ratio),
    bend: AutoMovieEngineVector3.prepareLerp(
      lower.worldPosition,
      floor.point(knee),
    )(ratio),
  });
}
