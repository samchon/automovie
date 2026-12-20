import { DIALOGUE_ENVELOPE_JAW } from "./DIALOGUE_ENVELOPE_JAW";

export function dialogueEnvelopeJaw(level: number): number {
  if (level <= 0) return 0;
  const dbfs: number = 20 * Math.log10(level);
  return (
    DIALOGUE_ENVELOPE_JAW.maximumOpeningMm *
    Math.min(1, Math.max(0, (dbfs - DIALOGUE_ENVELOPE_JAW.floorDbfs) / (DIALOGUE_ENVELOPE_JAW.fullDbfs - DIALOGUE_ENVELOPE_JAW.floorDbfs)))
  );
}
