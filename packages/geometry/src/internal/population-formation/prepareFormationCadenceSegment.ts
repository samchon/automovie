import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

/**
 * Convert each cue using its take's stride or its own period when stationary. A
 * segment without a gait turns the figure's first take over, and so does one whose
 * gait the figure has no take of. That gait is told where the formation is prepared.
 */
export function prepareFormationCadenceSegment<Take extends { strideMeters: number; periodSeconds: number }>(
  cycle: { takes: ReadonlyMap<string, Take>; fallback: Take },
): (
  previous: { advance: number; turn: number; take: Take },
  segment: IAutoMovieFormationCadenceSegment,
) => { advance: number; turn: number; take: Take } {
  const { takes, fallback } = cycle;
  return ({ advance, turn }, segment) => {
    const take: Take =
      segment.gait === null ? fallback : (takes.get(segment.gait) ?? fallback);
    if (take.strideMeters > 0) {
      advance += segment.distance / take.strideMeters;
      turn += segment.turn / take.strideMeters;
    } else advance += segment.seconds / take.periodSeconds;
    return { take, advance, turn };
  };
}
