import type { AutoMovieCliReviewTypes } from "../../review/AutoMovieCliReviewTypes";

/**
 * Resolve a direct caller's file review mode.
 *
 * Pass named operations through. A mark without a requested time replays. A
 * mark with file and time rebinds. A file with time and note creates a mark.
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
