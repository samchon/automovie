import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";
import { preparePlaceStandFoot } from "./preparePlaceStandFoot";

/**
 * Prepare the mean displacement of the ankles from where they settle.
 * Returns: The stage of the feet; its reader gives the displacement at a ratio
 * of their settling, world metres.
 */
export function prepareStandFeetOffset(
  body: IAutoMovieMotionHumanBody,
): (feet: IHumanStandFeet) => (ratio: number) => IAutoMovieVector3 {
  const placeLeft: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "left");
  const placeRight: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "right");
  return (feet: IHumanStandFeet) => {
    const { left, right, flat } = feet;
    const nearAt: ReturnType<typeof placeLeft> = placeLeft(left);
    const farAt: ReturnType<typeof placeRight> = placeRight(right);
    return (ratio: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(nearAt(ratio).ankle, flat.left),
          AutoMovieEngineVector3.subtract(farAt(ratio).ankle, flat.right),
        ),
        0.5,
      );
  };
}
