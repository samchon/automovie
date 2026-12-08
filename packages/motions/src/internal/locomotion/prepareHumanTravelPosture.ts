import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPlanHumanTravelStage as ITravelStage } from "./IPlanHumanTravelStage";

/**
 * Keep every stage's local clock when selecting its full or projected reader.
 */
export function prepareHumanTravelPosture(
  entry: IAutoMovieMotionHumanPosture,
  walking: readonly ITravelStage[],
  settling: ITravelStage | undefined,
): Pick<IAutoMovieMotionHumanActionPlan, "posture" | "preparePosture"> {
  const stages: readonly ITravelStage[] =
    settling === undefined ? walking : [...walking, settling];
  function prepareRead(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const postures: readonly IAutoMovieMotionHumanActionPlan.Read[] = stages.map(
      ({ plan }: ITravelStage): IAutoMovieMotionHumanActionPlan.Read =>
        channels === undefined
          ? plan.posture
          : (plan.preparePosture?.(channels) ?? plan.posture),
    );
    return (t, projection, evaluation) => {
      for (let i: number = stages.length - 1; i >= 0; --i) {
        const stage: ITravelStage = stages[i]!;
        if (t < stage.start) continue;
        if (stage.held !== undefined && t >= stage.end) return stage.held;
        return postures[i]!(
          Math.min(t, stage.end) - stage.start,
          projection,
          evaluation,
        );
      }
      return entry;
    };
  }
  return { posture: prepareRead(), preparePosture: prepareRead };
}
