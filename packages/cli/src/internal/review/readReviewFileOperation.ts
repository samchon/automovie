import type { AutoMovieCliReviewTypes } from "../../review/AutoMovieCliReviewTypes";

/*
 * Name the mode of a direct caller's file review options.
 *
 * A named operation is already typed and passes through. Older untagged
 * options take the mode the command line gives the same fields: a mark without
 * a requested time replays, a mark with a file and time rebinds, and a file,
 * time and note without a mark create. Other untagged combinations name no
 * mode.
 */
export function readReviewFileOperation(
  options:
    | AutoMovieCliReviewTypes.FileOperation
    | AutoMovieCliReviewTypes.ILegacyFileOptions,
): AutoMovieCliReviewTypes.FileOperation {
  if (options.type !== undefined) return options;
  const { file, mark, requested, note }: AutoMovieCliReviewTypes.FileOptions =
    options;
  if (mark !== null && requested === null)
    return {
      ...options,
      type: "replay",
      mark,
      requested,
      note: null,
      reviewer: null,
      decision: null,
      viewed: null,
    };
  if (file !== null && requested !== null) {
    if (mark !== null)
      return { ...options, type: "rebind", file, mark, requested };
    if (note !== null)
      return { ...options, type: "create", file, mark, requested, note };
  }
  throw new Error(
    "A new review mark needs --at or --from and --to, and --note",
  );
}
