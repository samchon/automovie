import type { IScoreDraft } from "./IScoreDraft";

/** The notes that are played, cues left out, by the part and voice they belong to. */
export function listScoreVoices(
  notes: readonly IScoreDraft[],
): IScoreDraft[][] {
  const byTrack: Map<number, Map<string | null, IScoreDraft[]>> = new Map();
  const ordered: IScoreDraft[][] = [];
  for (const note of notes) {
    if (note.cue) continue;
    let voices: Map<string | null, IScoreDraft[]> | undefined = byTrack.get(
      note.track,
    );
    if (voices === undefined) {
      voices = new Map();
      byTrack.set(note.track, voices);
    }
    let voice: IScoreDraft[] | undefined = voices.get(note.voice);
    if (voice === undefined) {
      voice = [note];
      voices.set(note.voice, voice);
      ordered.push(voice);
    } else {
      voice.push(note);
    }
  }
  return ordered;
}
