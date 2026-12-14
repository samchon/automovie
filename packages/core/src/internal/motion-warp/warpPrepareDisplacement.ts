import type {
  IAutoMovieMotionWarp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITranslation } from "./ITranslation";
import type { ITurn } from "./ITurn";
import type { ITurnPoint } from "./ITurnPoint";
import { prepareHeadingDifference } from "./prepareHeadingDifference";
import { prepareTranslation } from "./prepareTranslation";
import { prepareTurnPoint } from "./prepareTurnPoint";

/**
 * Bind the mask and optional world pivot for a landing correction.
 */
export function warpPrepareDisplacement(
  mask: (IAutoMovieMotionWarp.IMask) | undefined,
  pivot: (IAutoMovieVector3) | undefined,
): (
  landing: IAutoMovieRigidTransform,
  target: IAutoMovieRigidTransform,
) => IAutoMovieMotionWarp.IDisplacement {
  const turn: ITurn = prepareHeadingDifference(
    mask?.turn ?? "match",
    mask?.rotation ?? 1,
  );
  const translate: ITranslation = prepareTranslation(mask?.translation);
  const turnPoint: ITurnPoint = prepareTurnPoint(
    mask?.rotation === 0 ? undefined : pivot,
  );
  return (
    landing: IAutoMovieRigidTransform,
    target: IAutoMovieRigidTransform,
  ): IAutoMovieMotionWarp.IDisplacement => {
    const yaw: number = turn(landing, target);
    const point: IAutoMovieVector3 = turnPoint(landing.position, yaw);
    return { translation: translate(point, target), yaw };
  };
}
