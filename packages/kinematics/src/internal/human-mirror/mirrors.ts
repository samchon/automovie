import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
} from "@automovie/interface";

/** Whether the inputs, or any branch they may choose, play a mirror image. */
export function mirrors(
  binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
): boolean {
  if (!binding) return false;
  const { mirror, sided, against, instead } = binding;
  return !!mirror ||
    [sided?.left, sided?.right, against?.match, against?.otherwise, instead?.play].some(mirrors);
}
