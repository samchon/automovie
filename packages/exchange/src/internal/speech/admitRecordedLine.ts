import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieProductionLineReceipt,
  IAutoMovieProductionPhonemeChunk,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { formatCount } from "../text/formatCount";
import { decodeWaveSound } from "../wave/decodeWaveSound";
import { checkLinePhonemes } from "./checkLinePhonemes";
import { checkLineRecord } from "./checkLineRecord";
import { parseReceiptJson } from "./parseReceiptJson";

/**
 * Check that a sound file holds the recording of a line, whether a person or a
 * program spoke it. The digest is of the file's bytes, so the file may have any
 * format that the WAVE reader takes. The origin is carried and never read.
 */
export function admitRecordedLine(
  props: AutoMovieIngestAudio.IRecordingProps,
): AutoMovieIngestAudio.IRecording {
  function fail(field: string, message: string): never {
    throw new Error(
      `Recording "${props.receiptPath}" [${field}] ${message}`,
    );
  }
  const record: Record<string, unknown> = parseReceiptJson(props.receipt, fail);
  checkLineRecord(record, props.line, fail);
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    props.sound,
  );
  if (record.soundDigest !== digest)
    fail(
      "soundDigest",
      `records ${JSON.stringify(record.soundDigest)}, but "${props.soundPath}" digests to ${digest}.`,
    );
  const origin: unknown = record.origin ?? null;
  if (
    origin !== null &&
    (typeof origin !== "object" ||
      typeof (origin as Record<string, unknown>).kind !== "string")
  )
    fail("origin", "must be { kind, data } with a string kind.");
  const sound: AutoMovieIngestAudio.ISound = decodeWaveSound({
    path: props.soundPath,
    bytes: props.sound,
    sampleRate: props.sampleRate,
    matrix: props.matrix,
    maxBytes: props.maxBytes,
  });
  if (sound.format.sampleRate !== record.sourceSampleRate)
    fail(
      "sourceSampleRate",
      `records ${record.sourceSampleRate} Hz, but "${props.soundPath}" has ${sound.format.sampleRate} Hz.`,
    );
  if (sound.frames !== record.sourceSamples)
    fail(
      "sourceSamples",
      `records ${formatCount(record.sourceSamples, "sample")}, but "${props.soundPath}" holds ${sound.frames}.`,
    );
  const phonemeChunks: IAutoMovieProductionPhonemeChunk[] | undefined =
    checkLinePhonemes(record.phonemeChunks, record.sourceSamples, fail);
  const receipt: IAutoMovieProductionLineReceipt = {
    line: record.line,
    text: record.text,
    sourceSampleRate: record.sourceSampleRate,
    sourceSamples: record.sourceSamples,
    soundDigest: digest,
    ...(phonemeChunks === undefined ? {} : { phonemeChunks }),
    origin: origin as IAutoMovieProductionLineReceipt.IOrigin | null,
  };
  return {
    receipt,
    line: receipt.line,
    text: receipt.text,
    phonemeChunks: receipt.phonemeChunks ?? null,
    origin: receipt.origin ?? null,
    sound,
  };
}
