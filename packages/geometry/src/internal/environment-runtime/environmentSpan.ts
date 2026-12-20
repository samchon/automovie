import type { IAutoMovieEnvironmentSpan } from "@automovie/interface";

// build123d 1b696a9 geometry.py to_align_offset. The two origins are independent.
export function environmentSpan(
  length: number, width: number, spec: IAutoMovieEnvironmentSpan = {},
): number {
  const align = spec.align ?? "center";
  const own = spec.own ?? align;
  if (!(width > 0 && length > 0) || (spec.apart !== undefined && (own === "center" || spec.apart < 0)))
    throw new RangeError("Invalid run alignment or separation");
  const at: number = align === "start" ? 0 : align === "end" ? length : length / 2;
  const sign: number = own === "start" ? 1 : own === "end" ? -1 : 0;
  return at + sign * (width + (spec.apart ?? 0)) / 2 + (spec.offset ?? 0);
}
