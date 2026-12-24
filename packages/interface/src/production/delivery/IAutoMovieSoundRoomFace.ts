import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieSoundAbsorption } from "../../material/IAutoMovieSoundAbsorption";

/** One flat face of a room, from which the sounds in it come back. */
export interface IAutoMovieSoundRoomFace {
  /** Face id, unique within the room. */
  id: string;

  /**
   * The corners in the world metres of the shots that play in the room, against
   * the clock as seen from inside it. They lie in one plane.
   *
   * @minItems 3
   */
  outline: readonly IAutoMovieVector3[];

  /**
   * What the face absorbs. Null where that is not known: the average share that
   * the reverberation time of the room implies.
   */
  absorption: IAutoMovieSoundAbsorption | null;

  /**
   * Places in the face that absorb another share, such as a door, a window or a
   * passage. Where two of them overlap, the first counts. Omitted: none.
   */
  patches?: readonly IAutoMovieSoundRoomFace.IPatch[];
}

/** Members of a face of a room. */
export namespace IAutoMovieSoundRoomFace {
  /** A place in a face. */
  export interface IPatch {
    /**
     * The corners in world metres, in the plane of the face.
     *
     * @minItems 3
     */
    outline: readonly IAutoMovieVector3[];

    /** What the place absorbs, or null as for the face. An empty passage absorbs all. */
    absorption: IAutoMovieSoundAbsorption | null;
  }
}
