import type { IAutoMoviePreparationHost } from "@automovie/interface";

/**
 * Tell the page's host which stage of a person's skin has begun.
 *
 * @param subject The person or the shape that the work is for.
 * @param stage Name of the stage, or what the finished work found.
 * @param count Finished steps, for a stage of countable steps.
 * @param host The page's own realm, or a test's.
 */
export function tellHumanSkinStage(
  subject: string,
  stage: string,
  count?: IAutoMoviePreparationHost.IStageCount,
  host: Pick<IAutoMoviePreparationHost, "__automovieMotionProgress"> =
    globalThis as Partial<IAutoMoviePreparationHost>,
): void {
  host.__automovieMotionProgress?.({
    type: "stage",
    producer: "human.skin",
    subject,
    stage,
    ...(count && { count }),
  });
}
