import type {
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceTask,
} from "@automovie/interface";

/**
 * Tag the legacy shorthands. A bare name and an untagged row carry no tag.
 */
export function admitTask(
  input: IAutoMovieMotionHumanHandToFace.TaskInput,
): IAutoMovieMotionHumanHandToFaceTask {
  if (typeof input === "string") return { type: "named", name: input };
  if (input.type === undefined) return { type: "row", row: input };
  return input;
}
