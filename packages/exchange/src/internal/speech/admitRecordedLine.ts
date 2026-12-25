import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieProductionLineReceipt,
  IAutoMovieProductionPhonemeChunk,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { decodeWaveSound } from "../wave/decodeWaveSound";
import type { ILineSource } from "./ILineSource";
import { parseReceiptJson } from "./parseReceiptJson";
import { readLinePhonemes } from "./readLinePhonemes";
import { readLineRecord } from "./readLineRecord";

/**
 * Read the recording of a line, whether a person or a program spoke it, and hold its
 * receipt to the line and the sound. The digest is of the file's bytes, so the file may
 * have any format that the WAVE reader takes. The origin is carried and never read.
 *
 * The sound is returned whatever the receipt says, and the receipt with the measured
 * numbers and digest. Findings name each mismatch.
 */
export function admitRecordedLine(
  props: AutoMovieIngestAudio.IRecordingProps,
): AutoMovieIngestAudio.IRecording {
  const sound: AutoMovieIngestAudio.ISound = decodeWaveSound({
    path: props.soundPath,
    bytes: props.sound,
    sampleRate: props.sampleRate,
    matrix: props.matrix,
    maxBytes: props.maxBytes,
  });
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const record: Record<string, unknown> | null = parseReceiptJson(
    props.receipt,
    findings,
  );
  const source: ILineSource = {
    record: record ?? {},
    line: props.line,
    sampleRate: sound.format.sampleRate,
    frames: sound.frames,
    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(props.sound),
    // One finding stands for every field of a receipt that cannot be parsed.
    findings: record === null ? [] : findings,
  };
  const spoken: ReturnType<typeof readLineRecord> = readLineRecord(
    source,
    "soundDigest",
  );
  const phonemeChunks: IAutoMovieProductionPhonemeChunk[] | undefined =
    readLinePhonemes(
      source.record.phonemeChunks,
      sound.frames,
      source.findings,
    );
  const stated: unknown = source.record.origin ?? null;
  const known: boolean =
    typeof stated === "object" &&
    typeof (stated as Record<string, unknown> | null)?.kind === "string";
  if (stated !== null && !known)
    findings.push({
      path: "origin",
      reason: "It must be { kind, data } with a string kind and was ignored.",
    });
  const receipt: IAutoMovieProductionLineReceipt = {
    ...spoken,
    soundDigest: source.digest,
    ...(phonemeChunks === undefined ? {} : { phonemeChunks }),
    origin: known ? (stated as IAutoMovieProductionLineReceipt.IOrigin) : null,
  };
  return {
    receipt,
    line: receipt.line,
    text: receipt.text,
    phonemeChunks: receipt.phonemeChunks ?? null,
    origin: receipt.origin ?? null,
    sound,
    ...(findings.length === 0 ? {} : { findings }),
  };
}
