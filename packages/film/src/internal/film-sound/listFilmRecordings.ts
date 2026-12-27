import type { IAutoMovieMixFilmSound } from "@automovie/interface";

import type { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { FILM_SOUND_RATE } from "./FILM_SOUND_RATE";
import { listSingleCues } from "./listSingleCues";
import { readFilmSoundEvents } from "./readFilmSoundEvents";

/**
 * List the recordings that a film's sound list and events name, each once.
 *
 * A line or cue that repeats an id is not heard, so its files are not listed. An asset
 * stands at the first cue or event that plays it.
 */
export function listFilmRecordings(
  props: Pick<IAutoMovieMixFilmSound.IProps, "sound" | "events" | "eventPreparation">,
): AutoMovieFilmSound.IRecordingList {
  const lines: Map<string, AutoMovieFilmSound.IRecordingList.ILine> = new Map();
  for (const [index, line] of props.sound.lines.entries())
    if (!lines.has(line.id))
      lines.set(line.id, { line, path: `$input.sound.lines[${index}]` });
  const assets: Map<string, AutoMovieFilmSound.IRecordingList.IAsset> = new Map();
  function name(asset: string, path: string): void {
    if (!assets.has(asset)) assets.set(asset, { asset, path });
  }
  for (const { cue, index } of listSingleCues(props.sound.cues))
    name(cue.asset, `$input.sound.cues[${index}].asset`);
  for (const [index, event] of (readFilmSoundEvents(props)?.events ?? []).entries())
    if (event.sound?.source?.type === "recording")
      name(
        event.sound.source.asset,
        `$input.events.events[${index}].sound.source.asset`,
      );
  return {
    sampleRate: FILM_SOUND_RATE,
    lines: [...lines.values()],
    assets: [...assets.values()],
  };
}
