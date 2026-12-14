import type { FrameMode } from "./FrameMode";
import type { FrameTarget } from "./FrameTarget";
import type { IFrameBinding } from "./IFrameBinding";

export interface IFramePlan<Input> {
  still: boolean;
  bind(values: FrameTarget, mode: FrameMode): IFrameBinding<Input>;
}
