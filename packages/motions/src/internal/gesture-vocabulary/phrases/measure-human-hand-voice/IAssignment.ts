import type { Voiced as MeasureHumanHandVoiceVoiced } from "./Voiced";

export interface IAssignment extends MeasureHumanHandVoiceVoiced {
  index: number;
  pitch: number;
  finger: number;
  at: number;
  release: number;
}
