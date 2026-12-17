import type { IAssemblyContactPath } from "./IAssemblyContactPath";

/** Least permitted separation, in metres. */
export interface IAssemblyContactClearance extends IAssemblyContactPath {
  readonly type: "clearance";
  /** @minimum 0 */
  readonly minimum: number;
}
