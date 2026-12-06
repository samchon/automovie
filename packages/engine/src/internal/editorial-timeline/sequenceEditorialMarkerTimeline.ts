import {
  IAutoMovieSequenceEntry,
  IAutoMovieShot,
  type IAutoMoviePlaybackEditorialMarker,
  type IAutoMoviePlaybackEntry,
  type IAutoMovieSequence,
} from "@automovie/interface";

import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import type { IEditorialMarkerTimelineProps } from "./IEditorialMarkerTimelineProps";

export function sequenceEditorialMarkerTimeline(
  sequence: Pick<IAutoMovieSequence, "shots">,
  { timeline, shotById }: IEditorialMarkerTimelineProps,
): IAutoMoviePlaybackEditorialMarker[] {
  const markers: IAutoMoviePlaybackEditorialMarker[] = [];

  for (const entry of timeline.entries) {
    const shot: Pick<
      IAutoMovieShot,
      "duration" | "editorialMarkers"
    > = shotById.get(entry.shot)!.shot;
    const sourceStart: number = entry.offset;
    const source: IAutoMovieSequenceEntry = sequence.shots[entry.entry]!;
    const sourceDuration: number = source.trim?.duration ?? shot.duration;
    const trimEnd: number = sourceStart + sourceDuration;

    // A rounded-down zero-width source interval still has an authored
    // duration. Keep that boundary separate from the next cut's source start.
    const next: IAutoMoviePlaybackEntry | undefined =
      timeline.entries[entry.entry + 1];
    const sourceEnd: number =
      source.exactSourceEnd ??
      (source.trim !== null &&
      trimEnd > sourceStart &&
      next !== undefined &&
      next.shot === entry.shot &&
      sequence.shots[next.entry]!.transition === null &&
      next.offset > sourceStart &&
      Math.abs(next.offset - trimEnd) <= Number.EPSILON * trimEnd
        ? next.offset
        : trimEnd);
    const rate: number = entry.playbackRate ?? 1;
    const outputEnd: number = entry.start + entry.played;
    const collapsed: boolean = sourceEnd === sourceStart;
    for (const marker of shot.editorialMarkers ?? []) {
      const isPoint: boolean = marker.startSeconds === marker.endSeconds;
      const retainedStartSeconds: number = Math.max(
        marker.startSeconds,
        sourceStart,
      );
      const retainedEndSeconds: number = Math.min(
        marker.endSeconds,
        sourceEnd,
      );
      if (
        isPoint
          ? marker.startSeconds < sourceStart ||
            (marker.startSeconds !== sourceStart &&
              marker.startSeconds >= sourceEnd)
          : collapsed
            ? marker.startSeconds > sourceStart ||
              marker.endSeconds <= sourceStart
            : retainedStartSeconds >= retainedEndSeconds
      )
        continue;

      const outputStartSeconds: number = Math.min(
        outputEnd,
        entry.start + (retainedStartSeconds - sourceStart) / rate,
      );
      markers.push({
        id: marker.id,
        label: marker.label,
        startSeconds: marker.startSeconds,
        endSeconds: marker.endSeconds,
        entry: entry.entry,
        shot: entry.shot,
        retainedStartSeconds,
        retainedEndSeconds,
        outputStartSeconds,
        outputEndSeconds: isPoint
          ? outputStartSeconds
          : retainedEndSeconds === sourceEnd
            ? outputEnd
            : Math.min(
                outputEnd,
                entry.start + (retainedEndSeconds - sourceStart) / rate,
              ),
      });
    }
  }

  return markers.sort(
    (
      a: IAutoMoviePlaybackEditorialMarker,
      b: IAutoMoviePlaybackEditorialMarker,
    ): number =>
      a.outputStartSeconds - b.outputStartSeconds ||
      a.entry - b.entry ||
      AutoMovieEngineText.compareCodeUnits(a.id, b.id),
  );
}
