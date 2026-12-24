import type { IAutoMovieFormationCadenceSegment } from "@automovie/interface";

/**
 * Convert each cue using its take's stride or its own period when stationary. A
 * segment without a gait turns the figure's first take over, and so does one whose
 * gait the figure has no take of.
 *
 * @param tell Is given each gait without a take once, with the gaits that there are.
 */
export function prepareFormationCadenceSegment<Take extends { strideMeters: number; periodSeconds: number }>(
  cycle: { takes: ReadonlyMap<string, Take>; fallback: Take },
  tell?: (gait: string, known: readonly string[]) => void,
): (
  previous: { advance: number; turn: number; take: Take },
  segment: IAutoMovieFormationCadenceSegment,
) => { advance: number; turn: number; take: Take } {
  const { takes, fallback } = cycle;
  const told: Set<string> = new Set();
  return ({ advance, turn }, { gait, ...segment }) => {
    const known: Take | undefined = gait === null ? fallback : takes.get(gait);
    if (known === undefined && !told.has(gait!)) {
      told.add(gait!);
      tell?.(gait!, [...takes.keys()]);
    }
    const take: Take = known ?? fallback;
    if (take.strideMeters > 0) {
      advance += segment.distance / take.strideMeters;
      turn += segment.turn / take.strideMeters;
    } else advance += segment.seconds / take.periodSeconds;
    return { take, advance, turn };
  };
}
