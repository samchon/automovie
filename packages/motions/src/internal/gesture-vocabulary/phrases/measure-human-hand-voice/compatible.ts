import { spans as humanFingeringSpans } from "../../../piano-playing/human-fingering/spans";
import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";
import type { Instrument as MeasureHumanHandVoiceInstrument } from "./Instrument";

export function compatible(
  instrument: MeasureHumanHandVoiceInstrument,
  a: IMeasureHumanHandVoiceAssignment,
  b: IMeasureHumanHandVoiceAssignment,
): boolean {
  if (a.site === b.site) return false;
  if (a.side !== b.side || a.finger === 0 || b.finger === 0) return true;
  if (instrument.type === "strings")
    return a.at !== b.at ||
    a.finger !== b.finger;
  if (a.finger === b.finger) return false;
  if (instrument.type === "keys") {
    const interval: number = (a.side === "left" ? -1 : 1) * (b.pitch - a.pitch);
    return Math.sign(interval) === Math.sign(b.finger - a.finger) &&
      humanFingeringSpans(a.finger, b.finger, interval) < Infinity;
  }
  return instrument.type !== "fretted" ||
    Math.sign(b.fret! - a.fret!) * Math.sign(b.finger - a.finger) >= 0;
}
