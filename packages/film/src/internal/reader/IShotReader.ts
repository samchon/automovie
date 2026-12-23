import type { AutoMovieCompilerSide, IAutoMovieCompilerFilm, IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieProductionSoundEvent, IAutoMovieVector3 } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { frameInputs } from "../camera/frameInputs";

export interface IShotReader {
  readonly binding: IBinding;
  readonly inputs: ReturnType<typeof frameInputs>;
  readonly original: IAutoMoviePerformanceReader;
  readonly stage: IAutoMovieFilmView["environment"];
  readonly reader: IAutoMoviePerformanceReader;
  readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
  /** What each subject of a contact sounds as, and whether its size could be measured. */
  readonly contacts: ReadonlyMap<string, {
    readonly participant: IAutoMovieProductionSoundEvent.IContactParticipant;
    readonly measured: boolean;
  }>;
  readonly footfalls: ReadonlyMap<string, IAutoMovieProductionSoundEvent.IContact>;
  readonly pushes: readonly {
    readonly second: number;
    readonly position: IAutoMovieVector3;
    readonly sweep: IAutoMovieCompilerFilm.ISweep;
  }[];
  read(second: number, side?: AutoMovieCompilerSide): IFilmResult<IAutoMovieFilmView>;
  /** The camera of `read`. The performance is read only when the camera frames a performer. */
  camera(second: number, side?: AutoMovieCompilerSide): IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">>;
}
