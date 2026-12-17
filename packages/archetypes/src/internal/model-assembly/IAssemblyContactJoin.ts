import type { IAssemblyContactPath } from "./IAssemblyContactPath";

/** Maximum permitted penetration at a required contact, in metres. */
export interface IAssemblyContactJoin extends IAssemblyContactPath {
  readonly type: "join";
  /** @minimum 0 */
  readonly inset: number;
}
