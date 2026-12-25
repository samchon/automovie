import type {
  AutoMovieModelMaterial,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoomFace,
} from "@automovie/interface";

import { soundRoomFaces } from "../internal/early-reflections/soundRoomFaces";

/** Rooms of a film's sound from the rooms of its buildings. */
export namespace AutoMovieFilmSoundRoom {
  /**
   * The faces of `IAutoMovieSoundRoom` from those that close a room of a
   * building.
   *
   * An opening is a place in its face. It absorbs what the parts of its door or
   * window do, each by its area, and all of the sound where it is open. A foot of
   * a pillar in a floor gives nothing back.
   *
   * @param faces The faces of one room, in the world of the shots that play in it.
   * @param absorptionOf What a surface of a material absorbs, or null where
   *   nobody measured it, which takes the average share of the room.
   */
  export function faces(
    faces: readonly IAutoMovieEnvironmentRoomFace[],
    absorptionOf: (
      material: AutoMovieModelMaterial,
    ) => IAutoMovieSoundAbsorption | null,
  ): IAutoMovieSoundRoomFace[] {
    return soundRoomFaces(faces, absorptionOf);
  }
}
