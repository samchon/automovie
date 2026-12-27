import type { IScoreDraft } from "./IScoreDraft";

/** The notes that are played, cues left out, by the part and voice they belong to. */
export function listScoreVoices(
  notes: readonly IScoreDraft[],
): IScoreDraft[][] {
  const voices: Map<string, IScoreDraft[]> = new Map();
  for (const note of notes) {
    if (note.cue) continue;
    const key: string = JSON.stringify([note.track, note.voice]);
    const voice: IScoreDraft[] | undefined = voices.get(key);
    if (voice === undefined) voices.set(key, [note]);
    else voice.push(note);
  }
  return [...voices.values()];
}
