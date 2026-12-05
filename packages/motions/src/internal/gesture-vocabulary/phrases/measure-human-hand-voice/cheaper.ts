import type { IState as IMeasureHumanHandVoiceState } from "./IState";

export function cheaper(a: IMeasureHumanHandVoiceState, b: IMeasureHumanHandVoiceState): boolean {
  return a.span < b.span || (a.span === b.span &&
    (a.motion < b.motion || (a.motion === b.motion && a.approach < b.approach)));
}
