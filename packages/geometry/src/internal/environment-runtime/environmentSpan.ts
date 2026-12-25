import type { IAutoMovieEnvironmentSpan } from "@automovie/interface";

/**
 * Where the middle of a span of `width` lies along one of `length`, by a place of each.
 *
 * @reference [build123d](https://github.com/gumyr/build123d): an alignment of each side by itself
 */
export function environmentSpan(
  length: number, width: number, spec: IAutoMovieEnvironmentSpan | undefined, tell: (
    reason: string,
  ) => void,
): number {
  const { align = "center", own = align, apart, offset = 0 } = spec ?? {};
  // A separation needs an end to be measured from.
  if (apart !== undefined && (own === "center" ||
    apart < 0))
    tell("Invalid run alignment or separation");
  const at: number = align === "start"
    ? 0
    : align === "end"
      ? length
      : length / 2;
  const sign: number = own === "start" ? 1 : own === "end" ? -1 : 0;
  return at + sign * (width + Math.max(0, apart ?? 0)) / 2 + offset;
}
