import type { FrameMode } from "./FrameMode";
import type { IReadFrame } from "./IReadFrame";
import type { IReadRate } from "./IReadRate";
import type { IBindFrame } from "./IBindFrame";
import type { IFrameBinding } from "./IFrameBinding";
import { captureBinding } from "./captureBinding";

/** Evaluate a still composition once and defer its geometric refusal to read. */
export function bindFrame<Input>(
  still: boolean,
  mode: FrameMode,
  at: IReadFrame<Input>,
  rate: IReadRate<Input> | undefined,
  neighbor: IBindFrame<Input>,
): IFrameBinding<Input> {
  if (still && (mode === "sample" || mode === "fixed"))
    return { at: captureBinding(() => at(0)) };
  return { at, rate, neighbor: mode === "center" ? neighbor : undefined };
}
