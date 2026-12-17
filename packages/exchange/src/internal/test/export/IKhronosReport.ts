import type { IKhronosIssues } from "./IKhronosIssues";

/** Report fields checked by the recipient suite. */
export interface IKhronosReport {
  /** Errors, warnings and completeness of the returned list. */
  issues: IKhronosIssues;
}
