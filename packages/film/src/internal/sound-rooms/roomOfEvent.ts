import type {
  IAutoMovieProductionSoundEvent,
  IAutoMovieSoundRoom,
} from "@automovie/interface";

/**
 * Id of the room that an event sounds in: the one it names, or else the first
 * whose span and shots hold it. Null when it sounds in none.
 */
export function roomOfEvent(
  event: IAutoMovieProductionSoundEvent,
  rooms: readonly IAutoMovieSoundRoom[],
): string | null {
  if (event.sound?.room !== undefined) return event.sound.room;
  return rooms.find(({ startFrame = 0, endFrame = Infinity, shots }): boolean =>
    event.frame >= startFrame && event.frame < endFrame && (shots === undefined || shots.includes(event.shot)))?.id ?? null;
}
