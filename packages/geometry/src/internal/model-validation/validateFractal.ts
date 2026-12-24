import type {
  IAutoMovieProceduralPattern,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Admit the octaves of a noise: a stream within [0, 2^32 - 1] and at least one
 * octave of positive lacunarity and gain.
 */
export function validateFractal(
  { layer, octaves, lacunarity, gain }: IAutoMovieProceduralPattern.IFractal,
  path: string,
  collector: Pick<
    IAutoMovieViolationAppendSink.IPositiveRangeItems,
    "positive" | "range"
  >,
): void {
  collector.range(`${path}.layer`, layer, 0, 4294967295, "pattern layer");
  collector.range(`${path}.octaves`, octaves, 1, Infinity, "noise octaves");
  collector.positive(`${path}.lacunarity`, lacunarity, "noise lacunarity");
  collector.positive(`${path}.gain`, gain, "noise gain");
}
