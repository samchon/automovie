import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareTurnHumanPlacement } from "../../action-preparation/prepareTurnHumanPlacement";
import type { IHumanShuffle } from "../IHumanShuffle";

/**
 * A foot's place as it circles the stance's centre.
 */
export function prepareCircled(
  { turn, travel }: IHumanShuffle,
  from: IAutoMovieMotionHumanFoot.IPlacement,
  centre: IAutoMovieVector3,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const turned: (
    turn: number,
    travel: IAutoMovieVector3,
  ) => IAutoMovieMotionHumanFoot.IPlacement = prepareTurnHumanPlacement(
    from,
    centre,
  );
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement =>
    turned(turn * ratio, AutoMovieEngineVector3.scale(travel, ratio));
}
