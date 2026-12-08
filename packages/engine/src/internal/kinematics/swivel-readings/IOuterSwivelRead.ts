import type { ILegacyOuterSwivelRead } from "./ILegacyOuterSwivelRead";

export interface IOuterSwivelRead extends Omit<ILegacyOuterSwivelRead, "type"> {
  /** Discriminator of an outer-angle reading. */
  readonly type: "outer";
}
