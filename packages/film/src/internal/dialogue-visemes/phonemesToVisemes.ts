import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionPhonemesToVisemes,
  IAutoMovieProductionViseme,
  IAutoMovieResult,
} from "@automovie/interface";

import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { readPhonemes } from "./readPhonemes";

/** Time the phonemes of a line and give each its mouth. What cannot be read is left out with a finding. */
export function phonemesToVisemes(
  props: IAutoMovieProductionPhonemesToVisemes.IProps,
): IAutoMovieResult<IAutoMovieProductionViseme[], IAutoMovieConstraintError> {
  const output: IAutoMovieProductionViseme[] = [];
  const errors: IAutoMovieConstraintError[] = [];
  props.chunks.forEach(
    (chunk: IAutoMovieProductionPhonemeChunk, index: number): void => {
      if (chunk.endSample <= chunk.startSample) {
        errors.push(productionSoundFinding(
          "temporal", `$input.chunks[${index}]`, [chunk.startSample, chunk.endSample], "An end after the start",
          `Phoneme chunk ${index} must span an increasing sample interval, not ${chunk.startSample} to ${chunk.endSample}, so the mouth passes over it.`,
          "Correct the samples of the chunk.",
        ));
        return;
      }
      const phonemes: ReturnType<typeof readPhonemes> = readPhonemes(chunk.phonemes, index, errors);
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
          ...(phonemes.length === 1 ? {} : { estimated: true as const }),
        });
      });
    },
  );
  return errors.length
    ? { success: false, value: output, errors }
    : { success: true, value: output };
}
