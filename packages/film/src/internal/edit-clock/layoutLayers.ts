import type {
  AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieCompilerQueryContext, IAutoMovieResult,
  IAutoMovieSequence, IAutoMovieSequenceClipKey, IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { editInstant } from "../reader/editInstant";
import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISourceRange } from "./ISourceRange";
import { addTime } from "./addTime";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/** Place the clips of every layer on the clock of an edit whose entries are laid out. */
export function layoutLayers(
  layers: NonNullable<IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>["layers"]>,
  sources: ReadonlyMap<string, ISourceRange>,
  edit: Omit<IEdit, "layers">,
): IAutoMovieResult<ILayerSpan[], IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> {
  const errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
  const spans: ILayerSpan[] = [];
  const names: Set<string> = new Set();
  const ids: Set<string> = new Set(edit.spans.map(({ entry }): string => entry.entryId));
  const film: IRatio = edit.spans.at(-1)!.end;
  function fault(segments: readonly (string | number)[], value: unknown, reason: string, fix: string): void {
    errors.push(filmFinding("film.edit", "edit", segments, value, "A clip inside the film and its source", reason, fix));
  }
  for (const [i, layer] of layers.entries()) {
    if (names.has(layer.id)) fault(["layers", i, "id"], layer.id, "Repeated layer id.", "Give each layer its own id.");
    names.add(layer.id);
    let previous: IRatio | null = null;
    for (const [j, clip] of layer.clips.entries()) {
      const segments: readonly (string | number)[] = ["layers", i, "clips", j];
      const { id, trim, playbackRate, start: at, weights } = clip;
      const before: number = errors.length;
      if (ids.has(id)) fault([...segments, "id"], id, "Repeated id.", "Give each entry and each clip its own id.");
      ids.add(id);
      if (!(playbackRate > 0))
        fault([...segments, "playbackRate"], playbackRate, "The source map has no positive inverse.", "Choose a positive playback rate.");
      if (!(at >= 0 && at < edit.display.duration))
        fault([...segments, "start"], at, "The clip starts outside the film.", "Choose a second of the film.");
      if (weights && !covers(weights))
        fault([...segments, "weights"], weights, "Invalid coverage over time.",
          "Give at least one key, each later than the one before it, with a weight from 0 to 1.");
      const source: ISourceRange | undefined = sources.get(id);
      if (!source) fault([...segments, "shot"], clip.shot.id, "No bound source.", "Select an available shot.");
      if (!source || errors.length > before) continue;
      const length: IRatio = subtractTime(source.end, source.start);
      const offset: IRatio = exactSeconds(trim?.start ?? 0);
      const limit: IRatio = trim ? addTime(offset, exactSeconds(trim.duration)) : length;
      if (offset.n < 0n || subtractTime(limit, offset).n <= 0n || subtractTime(length, limit).n < 0n) {
        fault([...segments, "trim"], trim, "The trim leaves the source or reverses time.", "Select increasing bounds inside the shot.");
        continue;
      }
      const speed: IRatio = exactSeconds(playbackRate);
      const start: IRatio = editInstant(edit, at);
      const end: IRatio = addTime(start, scaleTime(subtractTime(limit, offset), { n: speed.d, d: speed.n }));
      if (subtractTime(film, end).n < 0n) {
        fault([...segments, "trim"], trim, "The clip ends after the film.", "Shorten the trim, start earlier or play faster.");
        continue;
      }
      if (previous && subtractTime(start, previous).n < 0n) {
        fault([...segments, "start"], at, "Two clips of one layer overlap.", "Order the clips by time, or put one of them on another layer.");
        continue;
      }
      previous = end;
      const opening: number = displayTime(start);
      const closing: number = displayTime(end);
      const central: IAutoMovieSequenceDisplay.IRange = {
        start: displayTime(offset), end: displayTime(limit), duration: displayTime(subtractTime(limit, offset)),
      };
      spans.push({
        segments, weights: weights ?? null, start, end, activeStart: start, activeEnd: end, offset, speed,
        origin: source.start, markers: source.markers ?? [],
        entry: {
          type: "play", entryId: id, filler: null, start: opening, end: closing, activeStart: opening, activeEnd: closing,
          play: {
            shotId: clip.shot.id, playbackRate, transition: null, played: displayTime(subtractTime(end, start)),
            central, trim: central,
          },
        },
      });
    }
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: spans };
}

function covers(keys: readonly IAutoMovieSequenceClipKey[]): boolean {
  return keys.length > 0 && keys.every(({ at, weight }: IAutoMovieSequenceClipKey, i: number): boolean =>
    at >= 0 && (i === 0 || at > keys[i - 1]!.at) && weight >= 0 && weight <= 1);
}
