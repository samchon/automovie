import type { IAutoMovieProductionPhonemeChunk } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/**
 * Read the optional phonemes of a spoken line: in order, none overlapping another and
 * all inside the sound.
 *
 * A chunk that passes the sound or begins before the end of the one before it is cut
 * to the free part. One without phonemes, without a span or with nothing left is left
 * out. Findings name each.
 *
 * @param samples Samples of the sound.
 */
export function readLinePhonemes(
  chunks: unknown,
  samples: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieProductionPhonemeChunk[] | undefined {
  if (chunks === undefined) return undefined;
  if (!Array.isArray(chunks)) {
    findings.push({
      path: "phonemeChunks",
      reason:
        "It must be an array of { phonemes, startSample, endSample } records and was ignored.",
    });
    return undefined;
  }
  const read: IAutoMovieProductionPhonemeChunk[] = [];
  let previousEnd: number = 0;
  for (const [index, chunk] of (chunks as unknown[]).entries()) {
    const { phonemes, startSample, endSample }: Record<string, unknown> =
      typeof chunk === "object" && chunk !== null
        ? (chunk as Record<string, unknown>)
        : {};
    const path: string = `phonemeChunks[${index}]`;
    if (
      typeof phonemes !== "string" ||
      phonemes.trim().length === 0 ||
      typeof startSample !== "number" ||
      typeof endSample !== "number"
    ) {
      findings.push({
        path,
        reason:
          "It needs phonemes, a startSample and an endSample and was left out.",
      });
      continue;
    }
    const start: number = Math.max(previousEnd, Math.round(startSample));
    const end: number = Math.min(samples, Math.round(endSample));
    const empty: boolean = !(start < end);
    if (empty || start !== startSample || end !== endSample)
      findings.push({
        path,
        reason: `It spans the samples ${startSample} to ${endSample}, of which ${previousEnd} to ${samples} are free. ${empty ? "Nothing is left of it." : `${start} to ${end} were taken.`}`,
      });
    if (empty) continue;
    read.push({
      ...(chunk as IAutoMovieProductionPhonemeChunk),
      startSample: start,
      endSample: end,
    });
    previousEnd = end;
  }
  return read;
}
