import type { FrameMode } from "./FrameMode";

export function withoutRate(mode: FrameMode): FrameMode {
  return mode === "sample" ? "fixed" : mode;
}
