import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";

/** One state of the fingering search and its accumulated costs. */
export interface IState {
  active: readonly IMeasureHumanHandVoiceAssignment[];
  previous?: IState;
  choice?: IMeasureHumanHandVoiceAssignment;
  span: number;
  motion: number;
  approach: number;
}
