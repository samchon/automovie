import type { IAutoMovieProductionPhonemeChunk } from "@automovie/interface";

/**
 * Check the optional phonemes of a spoken line: in order, none overlapping another and
 * all inside the sound.
 *
 * @param samples Samples of the sound, already compared with its file.
 */
export function checkLinePhonemes(
  chunks: unknown,
  samples: number,
  fail: (field: string, message: string) => never,
): IAutoMovieProductionPhonemeChunk[] | undefined {
  if (chunks === undefined) return undefined;
  if (!Array.isArray(chunks))
    fail(
      "phonemeChunks",
      "must be an array of { phonemes, startSample, endSample } records.",
    );
  let previousEnd: number = 0;
  for (const [index, chunk] of (chunks as unknown[]).entries()) {
    const { phonemes, startSample, endSample }: Record<string, unknown> =
      typeof chunk === "object" && chunk !== null
        ? (chunk as Record<string, unknown>)
        : {};
    const held: boolean =
      typeof phonemes === "string" &&
      phonemes.trim().length !== 0 &&
      Number.isSafeInteger(startSample) &&
      Number.isSafeInteger(endSample) &&
      (startSample as number) >= previousEnd &&
      (endSample as number) > (startSample as number) &&
      (endSample as number) <= samples;
    if (!held)
      fail(
        `phonemeChunks[${index}]`,
        `spans samples ${String(startSample)} to ${String(endSample)} with phonemes ${JSON.stringify(phonemes)}; a chunk carries phonemes over a nonempty interval inside [0, ${samples}] that starts at or after the previous chunk's end ${previousEnd}.`,
      );
    previousEnd = endSample as number;
  }
  return chunks as IAutoMovieProductionPhonemeChunk[];
}
