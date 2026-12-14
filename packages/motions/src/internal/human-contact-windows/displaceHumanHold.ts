import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The displacement comes before the grip's stored offset. */
export function displaceHumanHold(
  grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  kept: IAutoMovieRigidTransform,
  t: number,
  hand?: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const moved: IAutoMovieRigidTransform | undefined = grip.inHand?.(
    t,
    hand,
    grip.hand,
  );
  return moved === undefined
    ? kept
    : AutoMovieCoreRigidTransform.prepareCompose(moved)(kept);
}
