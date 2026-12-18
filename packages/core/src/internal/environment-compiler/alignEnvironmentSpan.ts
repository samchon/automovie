import type { IAutoMovieEnvironmentSpan } from "@automovie/interface";

/** Where the start, the middle and the end lie, as a part of the length. */
const PARTS: Readonly<
  Record<NonNullable<IAutoMovieEnvironmentSpan["align"]>, number>
> = { start: 0, center: 1 / 2, end: 1 };

/**
 * The middle of a thing along a run.
 *
 * Ported from `place_edge` and `place_alignment_center` of Holodeck `362b8ed`
 * (`ai2holodeck/generation/floor_objects.py`, Apache-2.0), where the ends or the
 * middles meet, and from `to_align_offset` of build123d `1b696a9`
 * (`src/build123d/geometry.py`, Apache-2.0), where a thing names its own point.
 *
 * @param span Which points meet, the free length to a mirror and the shift from
 *   there; the middles when absent.
 * @param length Length of the run, metres.
 * @param width Length of the thing along it, metres.
 * @returns Metres from the run's start.
 */
export function alignEnvironmentSpan(
  span: IAutoMovieEnvironmentSpan | undefined,
  length: number,
  width: number,
): number {
  const align: NonNullable<IAutoMovieEnvironmentSpan["align"]> =
    span?.align ?? "center";
  const own: NonNullable<IAutoMovieEnvironmentSpan["own"]> = span?.own ?? align;
  // Half the free length to its mirror, on the side that its own end leaves.
  const apart: number =
    ((span?.apart ?? 0) / 2) * (own === "end" ? -1 : own === "start" ? 1 : 0);
  return (
    length * PARTS[align] +
    width * (1 / 2 - PARTS[own]) +
    apart +
    (span?.offset ?? 0)
  );
}
