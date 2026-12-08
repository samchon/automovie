import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCarriedBy } from "./prepareCarriedBy";
import { rests } from "./rests";

/**
 * The world motions of the prop just gripped to each later stage that lays it
 * on a fixed world frame and moves it (`carriedBy`). The hand rides each
 * rigidly (`rigid`), so the grasp is chosen where the arm also holds the hand
 * at every one of them, as a lift's raised place. A stage that keeps the prop
 * where it was closed on (a load phase's hold) asks nothing of the grasp beyond
 * its closure.
 */
export function preparePlacements<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  prop: string,
): (t: number) => IAutoMovieRigidTransform[] {
  const stages: readonly {
    time: number;
    carried: (t: number) => IAutoMovieRigidTransform | undefined;
  }[] = (props.stages ?? []).map(
    (stage: IAutoMovieMotionHumanReach.IStage<Instant>) => ({
      time: props.phases.time(stage.start),
      carried: prepareCarriedBy(context, stage, prop),
    }),
  );
  return (t: number): IAutoMovieRigidTransform[] =>
    stages.flatMap(({ time, carried }): IAutoMovieRigidTransform[] => {
      if (time < t) return [];
      const motion: IAutoMovieRigidTransform | undefined = carried(t);
      return motion !== undefined && !rests(motion) ? [motion] : [];
    });
}
