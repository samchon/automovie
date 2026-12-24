import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

/**
 * Convert each cue using its take's stride or its own period when stationary. A
 * segment without a motion turns the figure's first take over, and so does one whose
 * motion the figure has no take of. That motion is told where the formation is prepared.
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
      segment.motion === null ? fallback : (takes.get(segment.motion) ?? fallback);
    if (take.strideMeters > 0) {
      advance += segment.distance / take.strideMeters;
      turn += segment.turn / take.strideMeters;
    } else advance += segment.seconds / take.periodSeconds;
    return { take, advance, turn };
  };
}
