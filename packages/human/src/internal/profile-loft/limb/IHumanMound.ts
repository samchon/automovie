import type { IHumanBreastBase } from "./IHumanBreastBase";

/** One breast of a pair on the trunk. */
export interface IHumanMound extends IHumanBreastBase {
  /** Place and direction of its foremost point on the trunk. */
  readonly place: number;
  readonly direction: number;
  /** How far the point stands over the rib cage, in millimetres. */
  readonly height: number;
}
