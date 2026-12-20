import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRenderTarget,
} from "@automovie/geometry";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieDecodedProductionAudioAsset,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import { decodeWaveAudio } from "../wave/decodeWaveAudio";
import { resampleProductionAudio } from "../wave/resampleProductionAudio";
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
    fail,
  );
  if (receipt.line !== props.line.id)
    fail(
      "line",
      `belongs to line "${receipt.line}", not to line "${props.line.id}".`,
    );
  if (receipt.text !== props.line.text)
    fail(
      "text",
      `records the text ${JSON.stringify(receipt.text)}, but line "${props.line.id}" says ${JSON.stringify(props.line.text)}.`,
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

  let previousEnd: number = 0;
  receipt.phonemeChunks?.forEach(
    (chunk: IAutoMovieProductionPhonemeChunk, index: number): void => {
      if (
        Number.isSafeInteger(chunk.startSample) === false ||
        Number.isSafeInteger(chunk.endSample) === false ||
        chunk.startSample < previousEnd ||
        chunk.endSample <= chunk.startSample ||
        chunk.endSample > receipt.sourceSamples ||
        chunk.phonemes.trim().length === 0
      )
        fail(
          `phonemeChunks[${index}]`,
          `spans samples ${chunk.startSample} to ${chunk.endSample} with phonemes ${JSON.stringify(chunk.phonemes)}; a chunk carries phonemes over a nonempty interval inside [0, ${receipt.sourceSamples}] that starts at or after the previous chunk's end ${previousEnd}.`,
        );
      previousEnd = chunk.endSample;
    },
  );

  const cacheKey: string = AutoMovieGeometryRenderTarget.autoMovieRenderDigest(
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
