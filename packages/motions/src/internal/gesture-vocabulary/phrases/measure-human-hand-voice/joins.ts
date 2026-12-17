import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";
import type { Instrument as MeasureHumanHandVoiceInstrument } from "./Instrument";

/** A reassigned held digit needs time to move and a key needs time to rise. */
export function joins(
  instrument: MeasureHumanHandVoiceInstrument,
  a: IMeasureHumanHandVoiceAssignment,
  b: IMeasureHumanHandVoiceAssignment,
): boolean {
  if (instrument.type === "strings") return true;
  if (a.site === b.site) return a.finger === 0 && b.finger === 0;
  return a.side !== b.side || a.finger !== b.finger || a.finger === 0;
}
