import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";

export interface IState {
  active: readonly IMeasureHumanHandVoiceAssignment[];
  previous?: IState;
  choice?: IMeasureHumanHandVoiceAssignment;
  span: number;
  motion: number;
  approach: number;
}
