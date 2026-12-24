import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView,
  IAutoMovieProductionSoundEvent,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { frameInputs } from "../camera/frameInputs";
import type { IStagedScene } from "../staged/IStagedScene";

/** A prepared shot, with what moves in its scene. */
export interface IShotReader {
  readonly binding: IBinding;
  readonly staged: IStagedScene;
  readonly inputs: ReturnType<typeof frameInputs>;
  readonly stage: IAutoMovieFilmView["environment"];
  readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
  /** Where the push holds the camera from each second on. Null where it could not place it, so the camera stands as intended. */
  readonly pushes: readonly {
    readonly second: number;
    readonly position: IAutoMovieVector3 | null;
    readonly sweep: IAutoMovieCompilerFilm.ISweep | null;
  }[];
  /** What each subject of a contact sounds as, and whether its size could be measured. */
  readonly contacts: ReadonlyMap<string, {
    readonly participant: IAutoMovieProductionSoundEvent.IContactParticipant;
    readonly measured: boolean;
  }>;
  /** The picture at a film second. Null where the scene has no pose or the camera no place. */
  read(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<IAutoMovieFilmView, IAutoMovieFilmView | null>;
  /** The camera of `read`. What moves is read only when the camera follows it. */
  camera(
    second: number,
    side?: AutoMovieCompilerSide,
  ): IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">>;
}
