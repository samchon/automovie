import type { IAutoMovieProductionAcousticResponse } from "../scene/IAutoMovieProductionAcousticResponse";
import type { IAutoMovieSoundRoomFace } from "./IAutoMovieSoundRoomFace";

/**
 * A room of a film, with the reverberation that its sounds have in it.
 *
 * The events that happen in it take it by themselves. A spoken line, a cue and
 * an event may also name it, for a recording made without a room.
 *
 * The level of the reverberation is the same everywhere in the room and follows
 * from its size and reverberation time. A near sound is therefore heard dry, and
 * a far one drowns in the room.
 */
export interface IAutoMovieSoundRoom {
  /** Room id, unique within the film. */
  id: string;

  /** Volume and surface of the room. */
  size: IAutoMovieProductionAcousticResponse.IRoom;

  /**
   * Seconds until the reverberation has fallen by 60 dB: about 0.4 for a
   * furnished living room, 2 for a concert hall and 8 for a cathedral.
   *
   * @exclusiveMinimum 0
   */
  reverberationTimeSeconds: number;

  /**
   * Reverberation time of each of several bands, by rising frequency. Omitted:
   * one time for all frequencies.
   *
   * @minItems 1
   */
  bands?: readonly IAutoMovieProductionAcousticResponse.IBand[];

  /**
   * Decibels by which the reverberation is louder than that of the real room;
   * negative for a drier one.
   *
   * @default 0
   */
  gainDb?: number;

  /**
   * The faces that close the room, by which its events are heard again as their
   * first echoes, each from its own side and at its own time. Those echoes tell
   * how near the walls are, which the reverberation cannot. The reverberation
   * then starts after them with what they leave. A spoken line and a cue have no
   * place in the room, and so the reverberation alone.
   *
   * Omitted: the reverberation alone for every sound.
   */
  faces?: readonly IAutoMovieSoundRoomFace[];

  /**
   * Most faces that a sound meets on its way as an echo of its own. Each more
   * costs as many times the work as the room has faces.
   *
   * @default 1
   * @type int64
   * @minimum 0
   */
  reflections?: number;

  /**
   * First film-global frame whose events happen in the room. Omitted: the first
   * of the film. A sound that began in the room rings on after the span.
   *
   * @type int64
   * @minimum 0
   */
  startFrame?: number;

  /**
   * Film-global frame after the last one whose events happen in the room.
   * Omitted: the end of the film.
   *
   * @type int64
   * @minimum 1
   */
  endFrame?: number;

  /**
   * Shots whose events happen in the room, by their ids. An empty list takes no
   * event, for a room that only lines and cues name. Omitted: the events of
   * every shot in the span. An event that several rooms take has the first of
   * them.
   */
  shots?: readonly string[];
}
