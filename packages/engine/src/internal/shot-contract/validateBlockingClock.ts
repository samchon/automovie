import type {
  IAutoMovieBeat,
  IAutoMovieBlocking,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/**
 * Locate duplicate beat ids, the unknown selected beat, and its nonpositive
 * duration.
 */
export function validateBlockingClock(
  out: IAutoMovieViolationCollector,
  beats: readonly Pick<IAutoMovieBeat, "id">[],
  clock: BlockingClock,
): void {
  beats.forEach(({ id }, index: number): void => {
    const existing: number = beats.findIndex(
      (other: Pick<IAutoMovieBeat, "id">): boolean => other.id === id,
    );
    if (existing < index)
      out.push(
        "type",
        `$script.beats[${index}].id`,
        `script beat id "${id}" is duplicated; first declared at $script.beats[${existing}].id`,
        id,
      );
  });
  if (
    !beats.some(
      (beat: Pick<IAutoMovieBeat, "id">): boolean => beat.id === clock.beat,
    )
  )
    out.push(
      "type",
      "$input.beat",
      `beat "${clock.beat}" must be one of the script's beats`,
      clock.beat,
    );
  if (clock.duration <= 0)
    out.push(
      "range",
      "$input.duration",
      `beat duration must be > 0 seconds, but was ${clock.duration}`,
      clock.duration,
    );
}

/**
 * The identity and duration of the beat the blocking chooses.
 */
type BlockingClock = Pick<IAutoMovieBlocking, "beat" | "duration">;
