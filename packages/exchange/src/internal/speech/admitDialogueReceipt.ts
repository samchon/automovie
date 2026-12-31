import type { IAutoMovieAdmitProductionTtsReceipt } from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { admitPreparedDialogueReceipt } from "./admitPreparedDialogueReceipt";
import { prepareDialogueAudio } from "./prepareDialogueAudio";

/**
 * Read the sound of a generated line and hold its receipt to the line and the sound.
 *
 * The sound is returned whatever the receipt says, and the receipt with the measured
 * numbers and digest. Findings name each mismatch.
 *
 * @throws As the WAVE reader does, for a file without a sound that it can read.
 */
export function admitDialogueReceipt(
  props: IAutoMovieAdmitProductionTtsReceipt.IProps,
): AutoMovieIngestAudio.IAdmission {
  const prepared = prepareDialogueAudio({
    path: props.pcmPath,
    bytes: props.pcm,
    sampleRate: props.sampleRate,
  });
  return admitPreparedDialogueReceipt({
    line: props.line,
    prepared,
    receipt: props.receipt,
  });
}
