import type { AutoMovieGeometryCaptureRecord } from "../../render/AutoMovieGeometryCaptureRecord";
import { readRetainedVideoClock } from "../capture-clock/readRetainedVideoClock";
import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import type { IStoredCaptureRecord } from "../capture-journal/IStoredCaptureRecord";
import { isCaptureFileName } from "../capture-journal/isCaptureFileName";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readStoredCaptureRecord } from "../capture-journal/readStoredCaptureRecord";
import { hasCellAddress } from "./hasCellAddress";
import { isSha256Digest } from "./isSha256Digest";

/**
 * Read the still addresses and source clock of a complete capture record.
 *
 * A journal without sheets or a diagnostic audit still qualifies when it
 * names its subject and drawn cells. Returns null for a record that is not
 * complete or lacks a subject name or rows.
 *
 * @param value Parsed bytes of a capture record.
 * @returns The retained stills and source, or null.
 */
export function readRetainedCaptureFrames(
  value: unknown,
): AutoMovieGeometryCaptureRecord.IRetainedFrames | null {
  const record: IStoredCaptureRecord | null = readStoredCaptureRecord(readCaptureRecordFields(value));
  if (record?.state !== "complete") return null;
  const { subject, rows, video }: ICaptureRecordFields = record.fields;
  const name: unknown = readCaptureRecordFields(subject)?.name;
  if (typeof name !== "string" || !Array.isArray(rows)) return null;
  const stills: AutoMovieGeometryCaptureRecord.IRetainedStill[] = [];
  for (const value of rows) {
    const raw: ICaptureRecordFields | null = readCaptureRecordFields(value);
    if (raw === null || raw.success !== true || !hasCellAddress(raw)) continue;
    // An unusable file still occupies its address. A second row cannot
    // qualify that frame merely because the first row's file was malformed.
    stills.push({
      view: raw.view,
      pass: raw.pass,
      time: raw.time,
      camera: typeof raw.camera === "string" ? raw.camera : null,
      file: isCaptureFileName(raw.file) ? raw.file : null,
      ...(isSha256Digest(raw.fileSha256)
        ? { fileSha256: raw.fileSha256 }
        : {}),
    });
  }
  return {
    subject: name,
    stills,
    source:
      video === null || video === undefined
        ? { type: "drawn" }
        : { type: "video", clock: readRetainedVideoClock(video) },
  };
}
