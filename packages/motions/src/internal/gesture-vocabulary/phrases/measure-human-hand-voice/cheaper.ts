import type { IState as IMeasureHumanHandVoiceState } from "./IState";

/** Order fingering states by span, then motion, then approach. */
export function cheaper(
  a: IMeasureHumanHandVoiceState,
  b: IMeasureHumanHandVoiceState,
): boolean {
  return a.span < b.span || (a.span === b.span &&
    (a.motion < b.motion ||
      (a.motion === b.motion &&
      a.approach < b.approach)));
}
