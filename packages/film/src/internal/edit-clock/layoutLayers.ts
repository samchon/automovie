import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieSequence,
  IAutoMovieSequenceClipKey,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { editInstant } from "../reader/editInstant";
import type { IEdit } from "./IEdit";
import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import type { ISourceRange } from "./ISourceRange";
import { addTime } from "./addTime";
import { centralRange } from "./centralRange";
import { clipKeys } from "./clipKeys";
import { displayTime } from "./displayTime";
import { exactSeconds } from "./exactSeconds";
import { orderTime } from "./orderTime";
import { scaleTime } from "./scaleTime";
import { subtractTime } from "./subtractTime";

/**
 * Place the clips of every layer on the clock of an edit whose entries are laid out.
 *
 * A clip that shows nothing inside the film is left out. Of every other one the
 * part is laid out that has a place.
 *
 * @param sources The part of its shot that each clip can show, or null for one
 *   whose shot already has its findings.
 */
export function layoutLayers(
  layers: NonNullable<IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence>["layers"]>,
  sources: ReadonlyMap<string, ISourceRange | null>,
  edit: Omit<IEdit, "layers">,
  ids: Set<string>,
  debit?: IAutoMovieCompilerRequest["debit"],
): IFilmResult<ILayerSpan[], ILayerSpan[]> {
  const found: IFindings = { errors: [], warnings: [] };
  const spans: ILayerSpan[] = [];
  const names: Set<string> = new Set();
  const film: IRatio = edit.spans.at(-1)!.end;
  function fault(
    segments: readonly (string | number)[],
    value: unknown,
    reason: string,
    fix: string,
  ): void {
    found.errors.push(
      filmFinding(
        "film.edit",
        "edit",
        segments,
        value,
        "A clip inside the film and its source",
        reason,
        fix,
      ),
    );
  }
  for (const [i, layer] of layers.entries()) {
    if (names.has(layer.id))
      fault(["layers", i, "id"], layer.id, "Repeated layer id.", "Give each layer its own id.");
    names.add(layer.id);
    let previous: IRatio | null = null;
    for (const [j, clip] of layer.clips.entries()) {
      debit?.("operations");
      const segments: readonly (string | number)[] = ["layers", i, "clips", j];
      const { id, playbackRate, start: at } = clip;
      if (ids.has(id)) {
        fault(
          [...segments, "id"],
          id,
          "Repeated id. The clip is left out.",
          "Give each entry and each clip its own id.",
        );
        continue;
      }
      ids.add(id);
      const source: ISourceRange | null | undefined = sources.get(id);
      if (!source) {
        if (source === undefined)
          fault([...segments, "shot"], clip.shot.id, "No bound source. The clip is left out.", "Select an available shot.");
        continue;
      }
      if (at < 0 || at >= edit.display.duration)
        fault([...segments, "start"], at, `The clip starts outside the film. ${at < 0 ? "It starts with the film." : "It is left out."}`,
          "Choose a second of the film.");
      if (at >= edit.display.duration) continue;
      if (playbackRate <= 0) fault([...segments, "playbackRate"], playbackRate,
        "The source map has no positive inverse. The clip plays at its own speed.", "Choose a positive playback rate.");
      const weights: readonly IAutoMovieSequenceClipKey[] | null = clip.weights
        ? clipKeys(clip.weights)
        : null;
      if (clip.weights && weights !== clip.weights)
        fault([...segments, "weights"], clip.weights, `Invalid coverage over time. ${weights ?
          "Its keys are taken in order, each with the nearest weight from 0 to 1 and with its windows cut at the edge of the picture." :
          "The clip covers all under it."}`,
          "Give at least one key, each later than the one before it, with a weight from 0 to 1. A window has an area inside the picture, and an outline at least three points.");
      const range: ReturnType<typeof centralRange> = centralRange(
        clip.trim,
        source,
      );
      if (range.reason !== null)
        fault([...segments, "trim"], clip.trim, range.reason, "Select increasing bounds inside the shot.");
      const speed: IRatio = exactSeconds(playbackRate > 0 ? playbackRate : 1);
      let { offset, limit }: ReturnType<typeof centralRange> = range;
      let start: IRatio = previous && displayTime(previous) === at
        ? previous
        : editInstant(edit, Math.max(0, at));
      if (previous && orderTime(start, previous) < 0n) {
        fault(
          [...segments, "start"],
          at,
          "Two clips of one layer overlap. The later one is seen from the end of the other.",
          "Order the clips by time, or put one of them on another layer.",
        );
        offset =
          addTime(offset, scaleTime(subtractTime(previous, start), speed));
        start = previous;
      }
      let end: IRatio = addTime(
        start,
        scaleTime(subtractTime(limit, offset), { n: speed.d, d: speed.n }),
      );
      if (orderTime(film, end) < 0n) {
        fault(
          [...segments, "trim"],
          clip.trim,
          "The clip ends after the film. It is cut where the film ends.",
          "Shorten the trim, start earlier or play faster.",
        );
        end = film;
        limit = addTime(offset, scaleTime(subtractTime(end, start), speed));
      }
      const opening: number = displayTime(start);
      const closing: number = displayTime(end);
      if (opening >= closing) continue;
      debit?.("occurrences");
      previous = end;
      const central: IAutoMovieSequenceDisplay.IRange = {
        start: displayTime(offset),
        end: displayTime(limit),
        duration: displayTime(subtractTime(limit, offset)),
      };
      spans.push({
        index: j,
        segments,
        weights,
        start,
        end,
        activeStart: start,
        activeEnd: end,
        offset,
        speed,
        origin: source.start,
        markers: source.markers ?? [],
        entry: {
          type: "play",
          entryId: id,
          filler: null,
          start: opening,
          end: closing,
          activeStart: opening,
          activeEnd: closing,
          play: {
            shotId: clip.shot.id,
            playbackRate: displayTime(speed),
            transition: null,
            played: displayTime(subtractTime(end, start)),
            central,
            trim: central,
          },
        },
      });
    }
  }
  return conclude(spans, found);
}
