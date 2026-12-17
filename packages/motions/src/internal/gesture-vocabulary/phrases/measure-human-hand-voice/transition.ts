import { spans as humanFingeringSpans } from "../../../piano-playing/human-fingering/spans";
import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";
import type { Instrument as MeasureHumanHandVoiceInstrument } from "./Instrument";

export function transition(
  instrument: MeasureHumanHandVoiceInstrument,
  previous: IMeasureHumanHandVoiceAssignment | undefined,
  next: IMeasureHumanHandVoiceAssignment,
): number {
  if (previous === undefined) return next.fret ?? 0;
  if (instrument.type === "fretted")
    return previous.fret === 0 || next.fret === 0 ? 0 : Math.abs(previous.fret! - next.fret!);
  if (
    instrument.type === "keys" &&
    previous.side === next.side &&
    previous.finger !== next.finger
  ) {
    const interval: number = (next.side === "left" ? -1 : 1) *
      (next.pitch -
      previous.pitch);
    const score: number = humanFingeringSpans(
      previous.finger,
      next.finger,
      interval,
    );
    if (score < Infinity) return score;
  }
  return Math.abs(previous.pitch - next.pitch);
}
