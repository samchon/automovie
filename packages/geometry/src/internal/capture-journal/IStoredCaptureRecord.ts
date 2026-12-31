import type { ICaptureRecordFields } from "./ICaptureRecordFields";

/**
 * The record state and fields shared by cleanup and evidence readers.
 */
export interface IStoredCaptureRecord {
  /**
   * Whether the round was still being drawn when the record was written.
   */
  readonly state: "running" | "complete";
  /**
   * The original JSON object.
   */
  readonly fields: ICaptureRecordFields;
}
