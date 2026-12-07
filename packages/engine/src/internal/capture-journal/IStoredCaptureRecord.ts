import type { ICaptureRecordFields as IFields } from "./ICaptureRecordFields";

/**
 * The record state and fields shared by cleanup and evidence readers.
 */
export interface IStoredCaptureRecord {
  /**
   * Normalized persisted state.
   */
  readonly type: "running" | "complete";
  /**
   * The original JSON object.
   */
  readonly fields: IFields;
}
