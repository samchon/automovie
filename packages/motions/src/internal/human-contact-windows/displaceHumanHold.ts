import { AutoMovieEngineRigidTransform } from "@automovie/engine";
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
    : AutoMovieEngineRigidTransform.prepareCompose(moved)(kept);
}
