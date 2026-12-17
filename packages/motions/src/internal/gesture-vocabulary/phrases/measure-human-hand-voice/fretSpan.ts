import type { IAssignment as IMeasureHumanHandVoiceAssignment } from "./IAssignment";

/** Measure the frets a set of stopped notes spans. */
export function fretSpan(
  assigned: readonly IMeasureHumanHandVoiceAssignment[],
): number {
  const frets: number[] = assigned.flatMap(
    ({ fret }: IMeasureHumanHandVoiceAssignment): number[] =>
      fret === undefined || fret === 0 ? [] : [fret],
  );
  return frets.length < 2 ? 0 : Math.max(...frets) - Math.min(...frets);
}
