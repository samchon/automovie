import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import type { ISight } from "./ISight";
import type { OfContext } from "./OfContext";
import type { OfResult } from "./OfResult";
import { READING } from "./READING";
import { prepareLay } from "./prepareLay";
import { prepareSight } from "./prepareSight";

/**
 * Place a near display on the reading line or a level camera at the same distance.
 *
 * @param context The body.
 * @param side The hand.
 * @param level Whether to use the performer's level heading for a camera.
 * @returns For the posture so far, whose trunk carries the eyes and the
 * shoulder, the place.
 */
export function preparePlace(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
  level: boolean = false,
): (
  posture: IAutoMovieMotionHumanPosture,
) => Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> {
  const sight: ReturnType<typeof prepareSight> = prepareSight(context, side);
  if (level)
    return (posture: IAutoMovieMotionHumanPosture): Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> => {
      const { eyes }: ISight = sight(posture);
      const point: IAutoMovieVector3 = prepareHumanFramePoint({
        origin: eyes,
        yaw: posture.yaw,
      })({ x: 0, y: 0, z: READING });
      return {
        point,
        normal: AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(eyes, point),
        ),
      };
    };
  const lay: ReturnType<typeof prepareLay> = prepareLay(context, side);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): Pick<IAutoMovieMotionHumanTarget.IPlace, OfResult> =>
    lay(posture, sight(posture));
}
