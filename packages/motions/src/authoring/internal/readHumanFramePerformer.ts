import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

/*
 * The context's reader of a performer, or none when the subject is not one: a
 * context refuses a subject it does not place as a performer, and that subject
 * is then read as a prop.
 */
function performerOf(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPerformerReader | undefined {
  try {
    return context.performer(subject);
  } catch {
    return undefined;
  }
}

export { performerOf as readHumanFramePerformer };
