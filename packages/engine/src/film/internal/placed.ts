import { IAutoMovieInteractionEvent } from "@automovie/interface";
import type {
  IAutoMoviePlaybackEntry,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";

/*
 * One play of `event` by `entry`, stamped with its projected `globalTime`.
 */
export function placed(
  event: IAutoMovieInteractionEvent,
  entry: IAutoMoviePlaybackEntry,
  globalTime: number,
): IAutoMoviePlaybackEvent {
  return {
    ...event,
    entry: entry.entry,
    shot: entry.shot,
    shotTime: event.time,
    globalTime,
  };
}
