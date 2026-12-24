import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Where a line or a cue lies around the listener while it sounds.
 *
 * One key holds it at one place, as a voice at the left edge of a still picture.
 * Several keys move it, and a key at a cut puts it where the next camera sees it.
 */
export interface IAutoMovieSoundPlace {
  /**
   * The places by rising frame. The first one holds before its frame and the last
   * one after it.
   *
   * @minItems 1
   */
  readonly keys: readonly IAutoMovieSoundPlace.IKey[];

  /**
   * Distance in metres within which the sound has its own level. Farther away it
   * is heard 6 dB lower for each doubling of the distance. The level of a line is
   * set before that, so the far line stays below the near one.
   *
   * Omitted: the distance does not change the level.
   *
   * @exclusiveMinimum 0
   */
  readonly referenceMeters?: number;
}
export namespace IAutoMovieSoundPlace {
  /** The place at one frame. */
  export interface IKey {
    /**
     * Film-global frame.
     *
     * @type int64
     * @minimum 0
     */
    readonly frame: number;

    /**
     * Place in metres in the frame of the camera: `x` to the right, `y` up and
     * `z` behind it, so `{ x: 0, y: 0, z: -2 }` is 2 m in front.
     */
    readonly position: IAutoMovieVector3;

    /**
     * True when the sound jumps here at this frame, as at a cut, and holds the
     * place before until then. Otherwise it moves here in a straight line.
     *
     * @default false
     */
    readonly cut?: boolean;
  }
}
