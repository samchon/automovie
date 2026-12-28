import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { decodeWaveAudio } from "../wave/decodeWaveAudio";
import { IS_LITTLE_ENDIAN } from "../wave/IS_LITTLE_ENDIAN";
import { resampleProductionAudio } from "../wave/resampleProductionAudio";
import { parseReceipt } from "./parseReceipt";
import { parseReceiptJson } from "./parseReceiptJson";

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
  // The file is decoded at its own rate, so the samples read are its bytes.
  const native: AutoMovieIngestAudio.IAsset = decodeWaveAudio({
    path: props.pcmPath,
    bytes: props.pcm,
  });
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const rate: number = native.sourceSampleRate;
  let sampleRate: number = props.sampleRate;
  if (!Number.isSafeInteger(sampleRate) || sampleRate <= 0) {
    findings.push({
      path: "sampleRate",
      reason: `The wanted rate ${sampleRate} is no positive whole number of samples per second. The rate of the file, ${rate}, was kept.`,
    });
    sampleRate = rate;
  }
  if (
    native.sourceFormat.encoding !== "float-f32le" ||
    native.sourceChannels !== 1
  )
    findings.push({
      path: "pcm",
      reason: `The receipt speaks of mono 32-bit float, but "${props.pcmPath}" has ${native.sourceChannels} channels of ${native.sourceFormat.encoding}. It was read as mono floats, and the digest is of these.`,
    });
  const { samples } = native;
  const bytes: Uint8Array = IS_LITTLE_ENDIAN
    ? new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)
    : new Uint8Array(samples.byteLength);
  if (!IS_LITTLE_ENDIAN) {
    const view: DataView = new DataView(bytes.buffer);
    for (let i: number = 0; i < samples.length; i++)
      view.setFloat32(i * 4, samples[i]!, true);
  }
  const record: Record<string, unknown> | null = parseReceiptJson(
    props.receipt,
    findings,
  );
  const receipt: IAutoMovieProductionTtsReceipt = parseReceipt({
    record: record ?? {},
    line: props.line,
    sampleRate: rate,
    frames: native.sourceFrames,
    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
    // One finding stands for every field of a receipt that cannot be parsed.
    findings: record === null ? [] : findings,
  });
  return {
    receipt,
    audio:
      sampleRate === rate
        ? native
        : {
            ...native,
            processing: {
              ...native.processing,
              kind:
                native.processing.kind === "copy"
                  ? "resample"
                  : "downmix-resample",
              outputSampleRate: sampleRate,
            },
            samples: resampleProductionAudio(native.samples, rate, sampleRate),
          },
    ...(findings.length === 0 ? {} : { findings }),
  };
}
