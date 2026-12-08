import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDuck,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanTrunkPoseCrouch } from "../trunk-pose/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseCrouched } from "../trunk-pose/prepareHumanTrunkPoseCrouched";
import { duckPrepareBowed } from "./duckPrepareBowed";

/**
 * A posture ducked by a solved duck: bowed by its share, then, with a drop,
 * crouched by it with the feet planted where the posture puts them
 * (`prepareHumanTrunkPoseCrouch`).
 */
export function prepareDucked(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): (
  duck: IAutoMovieMotionHumanDuck.IDuck,
) => IAutoMovieMotionHumanPosture {
  const bowed: (share: number) => IAutoMovieMotionHumanPosture =
    duckPrepareBowed(posture);
  return (
    duck: IAutoMovieMotionHumanDuck.IDuck,
  ): IAutoMovieMotionHumanPosture => {
    const bow: IAutoMovieMotionHumanPosture = bowed(duck.share);
    if (duck.drop === 0) return bow;
    return prepareHumanTrunkPoseCrouched(
      prepareHumanTrunkPoseCrouch(
        { body, standing: bow, depth: duck.drop, pitch: 0 },
        null,
      ),
    )(bow, 1);
  };
}
