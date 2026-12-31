import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";

/** Keep the same canonical order for direct loans and a postorder traversal. */
export function digestLoans(distinct: ReadonlySet<string>): string {
  return AutoMovieGeometryPlainContentOperations.digestPlainContent(
    [...distinct].sort(AutoMovieGeometryText.compareCodeUnits),
  );
}
