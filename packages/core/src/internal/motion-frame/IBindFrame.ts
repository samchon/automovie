import type { FrameTarget } from "./FrameTarget";
import type { IFrameBinding } from "./IFrameBinding";

export type IBindFrame<Input> = (values: FrameTarget) => IFrameBinding<Input>;
