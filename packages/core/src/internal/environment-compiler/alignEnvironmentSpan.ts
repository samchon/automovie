import type { IAutoMovieEnvironmentSpan } from "@automovie/interface";

/**
 * The middle of a thing along a run.
 *
 * Ported from `place_edge` and `place_alignment_center` of Holodeck `362b8ed`
 * (`ai2holodeck/generation/floor_objects.py`, Apache-2.0), where the ends or the
 * middles meet.
 *
 * @param span Which ends meet and the shift from there; the middles when absent.
 * @param length Length of the run, metres.
 * @param width Length of the thing along it, metres.
 * @returns Metres from the run's start.
 */
export function alignEnvironmentSpan(
  span: IAutoMovieEnvironmentSpan | undefined,
  length: number,
  width: number,
): number {
  const offset: number = span?.offset ?? 0;
  switch (span?.align ?? "center") {
    case "start":
      return width / 2 + offset;
    case "center":
      return length / 2 + offset;
    case "end":
      return length - width / 2 + offset;
  }
}
