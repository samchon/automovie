import type { Voiced as MeasureHumanHandVoiceVoiced } from "./Voiced";

/** A voiced note assigned to one finger with its press and release seconds. */
export interface IAssignment extends MeasureHumanHandVoiceVoiced {
  index: number;
  pitch: number;
  finger: number;
  at: number;
  release: number;
}
