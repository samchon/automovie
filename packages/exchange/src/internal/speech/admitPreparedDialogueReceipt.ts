import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IPreparedDialogueAudio } from "./IPreparedDialogueAudio";
import { parseReceipt } from "./parseReceipt";
import { parseReceiptJson } from "./parseReceiptJson";

/**
 * Validate one dialogue line's receipt against an already-decoded
 * {@link IPreparedDialogueAudio}, preserving independent per-line findings and
 * measured receipt fields without re-decoding or re-resampling the WAVE source.
 */
export function admitPreparedDialogueReceipt(props: {
  readonly line: IAutoMovieAdmitProductionTtsReceipt.IProps["line"];
  readonly prepared: IPreparedDialogueAudio;
  readonly receipt?: Uint8Array;
  readonly parsedReceipt?: {
    readonly record: Record<string, unknown> | null;
    readonly findings: readonly IAutoMovieGltfInspection.IFinding[];
  };
}): AutoMovieIngestAudio.IAdmission {
  const findings: IAutoMovieGltfInspection.IFinding[] = [
    ...props.prepared.rateFindings,
  ];
  let record: Record<string, unknown> | null;
  if (props.parsedReceipt !== undefined) {
    record = props.parsedReceipt.record;
    findings.push(...props.parsedReceipt.findings);
  } else {
    record = parseReceiptJson(props.receipt ?? new Uint8Array(0), findings);
  }
  const receipt: IAutoMovieProductionTtsReceipt = parseReceipt({
    record: record ?? {},
    line: props.line,
    sampleRate: props.prepared.native.sourceSampleRate,
    frames: props.prepared.native.sourceFrames,
    digest: props.prepared.pcmDigest,
    // One finding stands for every field of a receipt that cannot be parsed.
    findings: record === null ? [] : findings,
  });
  return {
    receipt,
    audio: props.prepared.audio,
    ...(findings.length === 0 ? {} : { findings }),
  };
}
