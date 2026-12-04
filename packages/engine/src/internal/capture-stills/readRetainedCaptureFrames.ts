import type { AutoMovieEngineCaptureRecord } from "../../render/AutoMovieEngineCaptureRecord";
import { AutoMovieEnginePicture } from "../../render/AutoMovieEnginePicture";
import { readRetainedVideoClock } from "../capture-clock/readRetainedVideoClock";
import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCaptureFileName as isFileName } from "../capture-journal/isCaptureFileName";
import type { IStoredCaptureRecord as IRecord } from "../capture-journal/IStoredCaptureRecord";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";
import { readStoredCaptureRecord as readRecord } from "../capture-journal/readStoredCaptureRecord";
import { hasCellAddress } from "./hasCellAddress";

/**
 * Read the still addresses and source clock of a complete capture record.
 *
 * A legacy journal without sheets or a diagnostic audit still qualifies when
 * it names its subject and drawn cells. Returns null for a record that is not
 * complete or lacks a subject name or rows.
 *
 * @param value Parsed bytes of a capture record.
 * @returns The retained stills and source, or null.
 */
export function readRetainedCaptureFrames(value: unknown): AutoMovieEngineCaptureRecord.IRetainedFrames | null {
  const record: IRecord | null = readRecord(fieldsOf(value));
  if (record?.type !== "complete") return null;
  const { subject, rows, video }: IFields = record.fields;
  const name: unknown = fieldsOf(subject)?.name;
  if (typeof name !== "string" || !Array.isArray(rows)) return null;
  const stills: AutoMovieEngineCaptureRecord.IRetainedStill[] = [];
  for (const value of rows) {
    const raw: IFields | null = fieldsOf(value);
    if (raw === null || raw.success !== true || !hasCellAddress(raw))
      continue;
    // An unusable file still occupies its address. A second row cannot
    // qualify that frame merely because the first row's file was malformed.
    stills.push({
      view: raw.view,
      pass: raw.pass,
      time: raw.time,
      camera: typeof raw.camera === "string" ? raw.camera : null,
      file: isFileName(raw.file) ? raw.file : null,
      ...(AutoMovieEnginePicture.isRawSha256(raw.fileSha256)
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
