import type {
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionPhonemesToVisemes,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import { readPhonemes } from "./readPhonemes";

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
      const phonemes: ReturnType<typeof readPhonemes> = readPhonemes(chunk.phonemes, index);
      // @todo A chunk times its whole text only. Once the speech generator gives
      // the time of each phoneme they are taken from it, and until then the
      // result should carry a mark that these equal shares are estimated.
      const share: number =
        (chunk.endSample - chunk.startSample) / Math.max(1, phonemes.length);
      phonemes.forEach((phoneme, order: number): void => {
        output.push({
          ...phoneme,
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
