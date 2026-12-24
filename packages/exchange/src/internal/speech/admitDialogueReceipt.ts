import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import { decodeWaveAudio } from "../wave/decodeWaveAudio";
import { resampleProductionAudio } from "../wave/resampleProductionAudio";
import { checkLinePhonemes } from "./checkLinePhonemes";
import { parseReceipt } from "./parseReceipt";

/** Check that the supplied speech receipt belongs to this dialogue request. */
export function admitDialogueReceipt(
  props: IAutoMovieAdmitProductionTtsReceipt.IProps,
): IAutoMovieAdmitProductionTtsReceipt.IResult {
  function fail(field: string, message: string): never {
    throw new Error(
      `Dialogue receipt "${props.receiptPath}" [${field}] ${message}`,
    );
  }
  if (props.sampleRate <= 0)
    fail("sampleRate", "the output rate must be positive in Hz.");
  const receipt: IAutoMovieProductionTtsReceipt = parseReceipt(
    props.receipt,
    props.line,
    fail,
  );

  // The file is decoded at its own rate, so the samples read are its bytes.
  const native: IAutoMovieDecodedProductionAudioAsset =
    decodeWaveAudio({
      path: props.pcmPath,
      bytes: props.pcm,
      sampleRate: receipt.sourceSampleRate,
    });
  if (
    native.sourceFormat.encoding !== "float-f32le" ||
    native.sourceChannels !== 1 ||
    native.sourceSampleRate !== receipt.sourceSampleRate
  )
    fail(
      "sourceSampleRate",
      `requires "${props.pcmPath}" to be mono 32-bit float at ${receipt.sourceSampleRate} Hz, but it is ${native.sourceChannels}-channel ${native.sourceFormat.encoding} at ${native.sourceSampleRate} Hz.`,
    );
  if (native.sourceFrames !== receipt.sourceSamples)
    fail(
      "sourceSamples",
      `records ${formatCount(receipt.sourceSamples, "sample")}, but "${props.pcmPath}" holds ${native.sourceFrames}.`,
    );
  checkLinePhonemes(receipt.phonemeChunks, receipt.sourceSamples, fail);
  const bytes: Uint8Array = new Uint8Array(native.samples.length * 4);
  const view: DataView = new DataView(bytes.buffer);
  native.samples.forEach((sample: number, index: number): void =>
    view.setFloat32(index * 4, sample, true),
  );
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  if (digest !== receipt.pcmDigest)
    fail(
      "pcmDigest",
      `records ${receipt.pcmDigest}, but the samples of "${props.pcmPath}" digest to ${digest}.`,
    );

  const cacheKey: string = AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize([
      receipt.text,
      receipt.model,
      receipt.modelRevision,
      receipt.conditioning,
      receipt.inferenceArguments,
    ]),
  );
  if (cacheKey !== receipt.cacheKey)
    fail(
      "cacheKey",
      `records ${receipt.cacheKey}, but its request recomputes to ${cacheKey}.`,
    );

  const resampling: boolean = receipt.sourceSampleRate !== props.sampleRate;
  return {
    receipt,
    audio: {
      ...native,
      // Admission above refused every non-mono source, so this is a mono copy.
      processing: {
        kind: resampling ? "resample" : "copy",
        outputChannels: 1,
        outputSampleRate: props.sampleRate,
        matrix: [[1]],
      },
      samples: resampling
        ? resampleProductionAudio(
            native.samples,
            receipt.sourceSampleRate,
            props.sampleRate,
          )
        : native.samples,
    },
  };
}
