import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureRecord,
  IAutoMovieCaptureTime,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionTrail,
  IAutoMovieRetainedWorldRootComparison,
  IAutoMovieInspectionPickHit,
} from "@automovie/interface";

import { AutoMovieEngineFrameClock } from "../film/AutoMovieEngineFrameClock";
import { AutoMovieEnginePicture } from "./AutoMovieEnginePicture";
import { readCaptureMotionTrails } from "./internal/readCaptureMotionTrails";
import { readStoredWorldRoot } from "./internal/readStoredWorldRoot";

/** Admit stored capture journals and expose the data each reader can use. */
export namespace AutoMovieEngineCaptureRecord {
  /** Check an in-folder filename without path steps or device prefixes. */
  export function isFileName(value: unknown): value is string {
    return typeof value === "string" && CAPTURE_FILE_NAME.test(value);
  }

  /** Read safe local names from a running or complete ownership journal. */
  export function ownedFiles(value: unknown): readonly string[] | null {
    const record: IRecord | null = readRecord(fieldsOf(value));
    const files: unknown = record?.fields.files;
    return Array.isArray(files) && files.every(isFileName) ? files : null;
  }

  /**
   * Read the picks a drawn row records: what lies under each point the capture
   * request asked, in the request's order.
   *
   * @param value A drawn row's parsed `picks` member.
   * @returns The picks, or null when the value is not an array of picks, each
   *   with its point, its hits nearest first and the paths it skipped.
   */
  export function picks(value: unknown): IAutoMovieInspectionPick[] | null {
    return Array.isArray(value) && value.every(isPick) ? value : null;
  }

  /**
   * Read a complete round with comparable cells, any valid retained source
   * trails, and any recorded audit. A legacy row can omit the trails.
   */
  export function comparison(
    value: unknown,
  ): IAutoMovieCaptureRecord.IComparison | null {
    const record: IRecord | null = readRecord(fieldsOf(value));
    if (record?.type !== "complete") return null;
    const { rows, diagnostics, files }: IFields = record.fields;
    if (
      !Array.isArray(files) ||
      !files.every(isFileName) ||
      !Array.isArray(rows) ||
      !rows.every(isComparisonCell) ||
      (diagnostics !== undefined && !isAudit(diagnostics))
    )
      return null;
    return { rows, ...(diagnostics === undefined ? {} : { diagnostics }) };
  }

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
  export function retainedFrames(value: unknown): IRetainedFrames | null {
    const record: IRecord | null = readRecord(fieldsOf(value));
    if (record?.type !== "complete") return null;
    const { subject, rows, video }: IFields = record.fields;
    const name: unknown = fieldsOf(subject)?.name;
    if (typeof name !== "string" || !Array.isArray(rows)) return null;
    const stills: IRetainedStill[] = [];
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

  /** The stills of a complete capture and the source that produced them. */
  export interface IRetainedFrames {
    /** Recorded subject name. */
    readonly subject: string;

    /** Every drawn cell, in record order. */
    readonly stills: readonly IRetainedStill[];

    /** A drawn subject or a decoded video with its clock. */
    readonly source: IRetainedSource;
  }

  /** One drawn cell's address, camera and stored file. */
  export interface IRetainedStill
    extends IAutoMovieCaptureRecord.IObservedCellAddress {
    /** Recorded camera JSON, or null when absent. */
    readonly camera: string | null;

    /** Plain stored still name, or null when the row names none. */
    readonly file: string | null;

    /** SHA-256 of the stored still's bytes, when recorded. */
    readonly fileSha256?: string;
  }

  /** Where the retained stills came from. */
  export type IRetainedSource = IDrawnSource | IVideoSource;

  /** Stills drawn from a subject. */
  export interface IDrawnSource {
    /** Selects a drawn subject. */
    readonly type: "drawn";
  }

  /** Stills decoded from a video file. */
  export interface IVideoSource {
    /** Selects a decoded video. */
    readonly type: "video";

    /** The decoder's presentation clock, or why it is unusable. */
    readonly clock: IRetainedVideoClock;
  }

  /** An exact decoder clock or the reason none is available. */
  export type IRetainedVideoClock = IExactClock | IUnusableClock;

  /** Presentation timestamps bound to one file and stream. */
  export interface IExactClock {
    /** The extraction recorded every selected frame's ticks. */
    readonly success: true;

    /** SHA-256 of the decoded file. */
    readonly fileSha256: string;

    /** Absolute decoded stream index. */
    readonly streamIndex: number;

    /** Timestamp of each native frame index. */
    readonly times: ReadonlyMap<
      number,
      IAutoMovieDeliveryContentAudit.ITimestamp
    >;
  }

  /** A decoded record whose clock cannot address its frames. */
  export interface IUnusableClock {
    /** No exact clock is available. */
    readonly success: false;

    /** The clock is absent, or names an invalid or repeated frame. */
    readonly reason: "missing" | "invalid-frame";
  }

  /**
   * Read a complete capture record for a retained world-root comparison.
   *
   * @param value Parsed bytes of a capture record.
   * @returns The subject clock, rows, files, measured root and played cue, or
   *   null when the record is not a complete comparable round.
   */
  export function worldRoot(
    value: unknown,
  ): IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null {
    const fields: IFields | null = fieldsOf(value);
    const admitted: IAutoMovieCaptureRecord.IComparison | null =
      comparison(value);
    return fields === null || admitted === null
      ? null
      : readStoredWorldRoot(fields, admitted);
  }

  /**
   * Read diagnostic evidence from a complete round. Older observations can omit
   * sheet layout and audit counters; they still need usable cell clocks,
   * coverage, findings, and still identities. Coverage can retain the paths and
   * static or swept basis the checker supplied. Drawn rows can carry
   * source-backed motion trail segments with aligned clocks and positions.
   * Malformed retained trails make the record unreadable. Hash and scope
   * verification are the consumer's responsibility.
   */
  export function observe(
    value: unknown,
  ): IAutoMovieCaptureRecord.IObservation {
    const raw: IFields | null = fieldsOf(value);
    if (raw === null || (raw.type === undefined && raw.state === undefined))
      return { success: false, reason: "missing" };
    const record: IRecord | null = readRecord(raw);
    if (record?.type !== "complete")
      return { success: false, reason: "unfinished" };
    const { subject, rows, diagnostics, comparison }: IFields = record.fields;
    const name: unknown = fieldsOf(subject)?.name;
    if (
      typeof name !== "string" ||
      !Array.isArray(rows) ||
      !hasObservations(diagnostics)
    )
      return { success: false, reason: "malformed" };

    const admitted: IAutoMovieCaptureRecord.IObservationCell[] = [];
    for (const row of rows) {
      const cell: IAutoMovieCaptureRecord.IObservationCell | null =
        readCell(row);
      if (cell === null) return { success: false, reason: "malformed" };
      admitted.push(cell);
    }
    const unmatched: readonly IAutoMovieCaptureRecord.IUnmatchedError[] | null =
      readUnmatchedErrors(comparison);
    if (unmatched === null) return { success: false, reason: "malformed" };
    return {
      success: true,
      subject: name,
      rows: admitted,
      coverage: diagnostics.coverage,
      episodes: diagnostics.episodes,
      unmatched,
    };
  }

  function isPick(value: unknown): value is IAutoMovieInspectionPick {
    if (!isObject(value)) return false;
    const { point, hits, skipped }: Readonly<Record<string, unknown>> = value;
    return (
      isObject(point) &&
      typeof point.u === "number" &&
      typeof point.v === "number" &&
      Array.isArray(hits) &&
      hits.every(isHit) &&
      Array.isArray(skipped) &&
      skipped.every((path: unknown): boolean => typeof path === "string")
    );
  }

  function isHit(value: unknown): value is IAutoMovieInspectionPickHit {
    if (!isObject(value)) return false;
    const {
      path,
      node,
      bone,
      material,
      materialType,
      opaque,
      depth,
      point,
    }: Partial<Record<keyof IAutoMovieInspectionPickHit, unknown>> = value;
    return (
      typeof path === "string" &&
      typeof node === "string" &&
      (bone === null ||
        (isObject(bone) &&
          typeof bone.name === "string" &&
          typeof bone.weight === "number")) &&
      (material === null || typeof material === "string") &&
      typeof materialType === "string" &&
      typeof opaque === "boolean" &&
      typeof depth === "number" &&
      isObject(point) &&
      typeof point.x === "number" &&
      typeof point.y === "number" &&
      typeof point.z === "number"
    );
  }

  function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }
}

/*
 * The plain name a capture can own below its output directory.
 */
const CAPTURE_FILE_NAME: RegExp = /^(?!\.{1,2}$)[^/\\:\0]+$/u;

/*
 * A JSON object's fields before admission.
 */
type IFields = Readonly<Record<string, unknown>>;

/*
 * The record state and fields shared by cleanup and evidence readers.
 */
interface IRecord {
  /*
   * Normalized persisted state.
   */
  readonly type: "running" | "complete";
  /*
   * The original JSON object.
   */
  readonly fields: IFields;
}

/*
 * Read an object without treating an array or primitive as an envelope.
 */
function fieldsOf(value: unknown): IFields | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as IFields)
    : null;
}

/*
 * Read the tagged envelope and reject contradictory old and new spellings.
 */
function readRecord(fields: IFields | null): IRecord | null {
  if (fields === null) return null;
  const type: unknown = fields.type === undefined ? fields.state : fields.type;
  return (type === "running" || type === "complete") &&
    (fields.state === undefined || fields.state === type)
    ? { type, fields }
    : null;
}

/*
 * Read an available decoder clock once and keep the exact native ticks.
 */
function readRetainedVideoClock(
  video: unknown,
): AutoMovieEngineCaptureRecord.IRetainedVideoClock {
  const presentation: IFields | null = fieldsOf(fieldsOf(video)?.presentation);
  if (presentation === null || presentation.success !== true)
    return { success: false, reason: "missing" };
  const { fileSha256, streamIndex, timeBase, frames }: IFields = presentation;
  if (
    !AutoMovieEnginePicture.isRawSha256(fileSha256) ||
    !isCount(streamIndex) ||
    !AutoMovieEngineFrameClock.isRatio(timeBase) ||
    !Array.isArray(frames)
  )
    return { success: false, reason: "missing" };

  const times: Map<number, IAutoMovieDeliveryContentAudit.ITimestamp> =
    new Map();
  for (const frame of frames) {
    const point: IFields | null = fieldsOf(frame);
    if (
      point === null ||
      !isCount(point.frame) ||
      typeof point.ticks !== "number" ||
      !Number.isSafeInteger(point.ticks) ||
      times.has(point.frame)
    )
      return { success: false, reason: "invalid-frame" };
    times.set(point.frame, { ticks: point.ticks, timeBase });
  }
  return { success: true, fileSha256, streamIndex, times };
}

/*
 * Check time on a subject clock, with an optional known grid index.
 */
function isCellTime(value: unknown): value is IAutoMovieCaptureTime {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.seconds === "number" &&
    (fields.frame === null || isCount(fields.frame))
  );
}

/*
 * Check the address shared by recorded stills and failed cells.
 */
function hasCellAddress(
  row: IFields,
): row is IFields & IAutoMovieCaptureRecord.IObservedCellAddress {
  return (
    typeof row.view === "string" &&
    typeof row.pass === "string" &&
    isCellTime(row.time)
  );
}

/*
 * A persisted still reference before it has been read or hashed.
 */
interface IStoredStill {
  /*
   * The record's successful draw state.
   */
  readonly success: true;
  /*
   * A plain stored still name.
   */
  readonly file: string;
  /*
   * The existing legacy pixel digest, when recorded.
   */
  readonly hash?: string;
  /*
   * The existing encoded-file digest, when recorded.
   */
  readonly fileSha256?: string;
  /*
   * Source-backed trails validated in the retained drawn row, when present.
   */
  readonly motionTrails?: readonly IAutoMovieInspectionTrail[];
}

/*
 * Check the persisted still fields that both readers trust.
 */
function isStill(row: IFields): row is IFields & IStoredStill {
  return (
    row.success === true &&
    AutoMovieEngineCaptureRecord.isFileName(row.file) &&
    (row.hash === undefined || typeof row.hash === "string") &&
    (row.fileSha256 === undefined || typeof row.fileSha256 === "string") &&
    (row.motionTrails === undefined ||
      readCaptureMotionTrails(row.motionTrails, isTime))
  );
}

/*
 * Admit the minimum draw outcome and address common to both readers.
 */
function readCell(
  value: unknown,
): IAutoMovieCaptureRecord.IObservationCell | null {
  const row: IFields | null = fieldsOf(value);
  if (row === null || !hasCellAddress(row)) return null;
  const { view, pass, time }: IAutoMovieCaptureRecord.IObservedCellAddress =
    row;
  if (row.success === false)
    return row.motionTrails === undefined
      ? { success: false, view, pass, time }
      : null;
  if (!isStill(row)) return null;
  return {
    success: true,
    view,
    pass,
    time,
    file: row.file,
    ...(row.hash === undefined ? {} : { hash: row.hash }),
    ...(row.fileSha256 === undefined ? {} : { fileSha256: row.fileSha256 }),
    ...(row.motionTrails === undefined
      ? {}
      : { motionTrails: row.motionTrails }),
  };
}

/*
 * Check the full cell metadata retained for round comparison, including the
 * build-up stage a staged round pairs its cells by.
 */
function isComparisonCell(
  value: unknown,
): value is IAutoMovieCaptureCellRecord {
  const row: IFields | null = fieldsOf(value);
  if (row === null || !hasCellAddress(row)) return false;
  const selection: IFields | null = fieldsOf(row.selection);
  if (
    !isCount(row.index) ||
    !AutoMovieEngineCaptureRecord.isFileName(row.name) ||
    !AutoMovieEngineCaptureRecord.isFileName(row.sheet) ||
    !isCount(row.row) ||
    !isCount(row.column) ||
    !isNullableString(row.label) ||
    (row.stage !== undefined && typeof row.stage !== "string") ||
    selection === null ||
    !isStrings(selection.parts) ||
    !(
      selection.kind === "whole" ||
      ((selection.kind === "alone" || selection.kind === "neighbours") &&
        typeof selection.unit === "string")
    )
  )
    return false;
  if (row.success === false)
    return typeof row.cause === "string" && row.motionTrails === undefined;
  return (
    isStill(row) &&
    typeof row.hash === "string" &&
    isNullableString(row.backend) &&
    isNullableString(row.camera) &&
    isNullableString(row.repeat) &&
    (row.resolved === null ||
      (Array.isArray(row.resolved) && row.resolved.every(isResolution)))
  );
}

/*
 * Read the fields retained for one resolved inspection pattern.
 */
function isResolution(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    (fields.role === "parts" ||
      fields.role === "hide" ||
      fields.role === "label" ||
      fields.role === "color" ||
      fields.role === "focus") &&
    typeof fields.pattern === "string" &&
    isStrings(fields.paths) &&
    isCount(fields.count)
  );
}

/*
 * Check a nonnegative discrete index or count.
 */
function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/*
 * Check a string list without depending on an inferred JSON array type.
 */
function isStrings(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item: unknown): boolean => typeof item === "string")
  );
}

/*
 * Admit one explicitly stated or unavailable optional identifier.
 */
function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

/*
 * Read ordered episodes and coverage before either consumer accesses them.
 */
function hasObservations(
  value: unknown,
): value is IAutoMovieInspectionDiagnostics.IObservations {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    Array.isArray(fields.episodes) &&
    fields.episodes.every(isEpisode) &&
    Array.isArray(fields.coverage) &&
    fields.coverage.every(isCoverage)
  );
}

/*
 * Check those audit summary fields a complete comparison retains.
 */
function isAudit(
  value: unknown,
): value is IAutoMovieInspectionDiagnostics.IAudit {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    hasObservations(fields) &&
    isCount(fields.observedOutputFrames) &&
    (fields.expectedOutputFrames === undefined ||
      isCount(fields.expectedOutputFrames)) &&
    typeof fields.hasBlockingFinding === "boolean" &&
    typeof fields.unresolvedRequiredCoverage === "boolean"
  );
}

/*
 * Check a recorded film clock and any source-local address.
 */
function isTime(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  if (
    fields === null ||
    typeof fields.filmSeconds !== "number" ||
    (fields.outputFrame !== undefined && !isCount(fields.outputFrame))
  )
    return false;
  if (fields.shot === undefined) return true;
  const shot: IFields | null = fieldsOf(fields.shot);
  return (
    shot !== null &&
    typeof shot.path === "string" &&
    typeof shot.seconds === "number"
  );
}

/*
 * Check one ordered witness or uncovered interval.
 */
function isInterval(
  value: unknown,
): value is IAutoMovieInspectionDiagnostics.IInterval {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.from === "number" &&
    typeof fields.to === "number" &&
    fields.from <= fields.to
  );
}

/*
 * Check the finding payload read and carried by a round comparison.
 */
function isObservation(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  const finding: IFields | null = fieldsOf(fields?.finding);
  const witness: IFields | null = fieldsOf(finding?.witness);
  return (
    isTime(fields?.time) &&
    finding !== null &&
    witness !== null &&
    typeof finding.check === "string" &&
    typeof finding.key === "string" &&
    typeof finding.code === "string" &&
    isStrings(finding.paths) &&
    (finding.category === "error" || finding.category === "warning") &&
    (finding.confidence === "candidate" ||
      finding.confidence === "confirmed") &&
    typeof finding.message === "string" &&
    (witness.time === undefined || isTime(witness.time)) &&
    (witness.rank === undefined || typeof witness.rank === "number") &&
    (witness.interval === undefined || isInterval(witness.interval)) &&
    (witness.point === undefined || isPoint(witness.point)) &&
    (witness.measurements === undefined ||
      (Array.isArray(witness.measurements) &&
        witness.measurements.every(isMeasurement)))
  );
}

/*
 * Check a witness point in world metres.
 */
function isPoint(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.x === "number" &&
    typeof fields.y === "number" &&
    typeof fields.z === "number"
  );
}

/*
 * Check the native numeric or exact textual value of a witness measure.
 */
function isMeasurement(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.name === "string" &&
    typeof fields.unit === "string" &&
    (typeof fields.value === "string" || typeof fields.value === "number") &&
    (fields.limit === undefined ||
      typeof fields.limit === "string" ||
      typeof fields.limit === "number")
  );
}

/*
 * Check a finding episode's identity, sample count and observed witnesses.
 */
function isEpisode(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.scope === "string" &&
    isCount(fields.samples) &&
    fields.samples > 0 &&
    (fields.sampledShotClock === undefined ||
      typeof fields.sampledShotClock === "boolean") &&
    isObservation(fields.first) &&
    isObservation(fields.worst) &&
    isTime(fields.last)
  );
}

/*
 * Check a coverage interval and the diagnostic outcome spanning it.
 */
function isCoverage(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  const coverage: IFields | null = fieldsOf(fields?.coverage);
  return (
    fields !== null &&
    coverage !== null &&
    typeof fields.scope === "string" &&
    isTime(fields.first) &&
    isTime(fields.last) &&
    isCount(fields.samples) &&
    fields.samples > 0 &&
    (fields.sampledShotClock === undefined ||
      fields.sampledShotClock === true) &&
    typeof coverage.check === "string" &&
    typeof coverage.key === "string" &&
    typeof coverage.required === "boolean" &&
    (coverage.paths === undefined ||
      (Array.isArray(coverage.paths) &&
        coverage.paths.every(
          (path: unknown) => typeof path === "string" && path.trim() !== "",
        ))) &&
    (coverage.basis === undefined ||
      coverage.basis === "static" ||
      coverage.basis === "swept") &&
    (coverage.success === true ||
      (coverage.success === false &&
        (coverage.type === "deferred" ||
          coverage.type === "unsupported" ||
          coverage.type === "excluded") &&
        typeof coverage.reason === "string"))
  );
}

/*
 * Read unresolved compared errors, keeping unbounded historical entries
 * conservative.
 */
function readUnmatchedErrors(
  value: unknown,
): readonly IAutoMovieCaptureRecord.IUnmatchedError[] | null {
  if (value === undefined || value === null) return [];
  const comparison: IFields | null = fieldsOf(value);
  if (comparison === null) return null;
  const findings: IFields | null = fieldsOf(comparison.findings);
  if (comparison.findings === undefined || findings?.success === false)
    return [];
  if (findings?.success !== true || !Array.isArray(findings.entries))
    return null;
  const errors: IAutoMovieCaptureRecord.IUnmatchedError[] = [];
  for (const value of findings.entries) {
    const entry: IFields | null = fieldsOf(value);
    if (
      entry === null ||
      (entry.category !== "error" && entry.category !== "warning")
    )
      return null;
    if (entry.state !== "unmatched" || entry.category !== "error") continue;
    const { scope, check, key, uncovered }: IFields = entry;
    if (
      typeof scope !== "string" ||
      typeof check !== "string" ||
      typeof key !== "string"
    )
      return null;
    errors.push({
      scope,
      check,
      key,
      ...(Array.isArray(uncovered) && uncovered.every(isInterval)
        ? { uncovered }
        : {}),
    });
  }
  return errors;
}
