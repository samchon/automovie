import type {
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionPhonemesToVisemes,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import { IPA_VISEMES } from "./IPA_VISEMES";
import { tokenizePhonemes } from "./tokenizePhonemes";

export function phonemesToVisemes(
  props: IAutoMovieProductionPhonemesToVisemes.IProps,
): IAutoMovieProductionViseme[] {
  const output: IAutoMovieProductionViseme[] = [];
  props.chunks.forEach(
    (chunk: IAutoMovieProductionPhonemeChunk, index: number): void => {
      if (chunk.endSample <= chunk.startSample)
        throw new Error(
          `Phoneme chunk ${index} must span an increasing sample interval, not ${chunk.startSample} to ${chunk.endSample}.`,
        );
      const phonemes: string[] = tokenizePhonemes(chunk.phonemes, index);
      const share: number =
        (chunk.endSample - chunk.startSample) / Math.max(1, phonemes.length);
      phonemes.forEach((phoneme: string, order: number): void => {
        output.push({
          phoneme,
          viseme: IPA_VISEMES[phoneme]!,
          startSample: chunk.startSample + share * order,
          endSample:
            order + 1 === phonemes.length
              ? chunk.endSample
              : chunk.startSample + share * (order + 1),
        });
      });
    },
  );
  return output;
}
