import type { ILegacyMiddleSwivelRead } from "./ILegacyMiddleSwivelRead";

export interface IMiddleSwivelRead extends Omit<
  ILegacyMiddleSwivelRead,
  "type"
> {
  /** Discriminator of a middle-angle reading. */
  readonly type: "middle";
}
