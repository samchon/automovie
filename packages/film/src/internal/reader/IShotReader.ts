import type { AutoMovieCompilerSide, IAutoMovieCompilerFilm, IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView, IAutoMoviePerformanceReader, IAutoMovieProductionSoundEvent, IAutoMovieVector3 } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { ICameraSample } from "../camera/ICameraSample";
import type { frameInputs } from "../camera/frameInputs";
import type { preparePlacementWay } from "../camera/preparePlacementWay";
import type { IStagedScene } from "../staged/IStagedScene";

/** A prepared shot, with what moves in its scene. */
export type IShotReader = IShotReader.IShot & (IShotReader.IPerformed | IShotReader.IStaged);

export namespace IShotReader {
  /** What every shot has. */
  export interface IShot {
    readonly binding: IBinding;
    readonly inputs: ReturnType<typeof frameInputs>;
    readonly stage: IAutoMovieFilmView["environment"];
    readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
    readonly pushes: readonly {
      readonly second: number;
      readonly position: IAutoMovieVector3;
      readonly sweep: IAutoMovieCompilerFilm.ISweep;
    }[];
    /** What each subject of a contact sounds as, and whether its size could be measured. */
    readonly contacts: ReadonlyMap<string, {
      readonly participant: IAutoMovieProductionSoundEvent.IContactParticipant;
      readonly measured: boolean;
    }>;
    read(second: number, side?: AutoMovieCompilerSide): IFilmResult<IAutoMovieFilmView>;
    /** The camera of `read`. What moves is read only when the camera follows it. */
    camera(second: number, side?: AutoMovieCompilerSide): IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">>;
  }

  /** The performance of its scene. */
  export interface IPerformed {
    readonly staged: null;
    readonly original: IAutoMoviePerformanceReader;
    readonly reader: IAutoMoviePerformanceReader;
    readonly footfalls: ReadonlyMap<string, IAutoMovieProductionSoundEvent.IContact>;
  }

  /** The staging of its scene. */
  export interface IStaged {
    readonly staged: IStagedScene;
    /** Where the camera stands in a state of the staging, before a push. Null where it has no place. */
    pose(sample: ICameraSample): IAutoMovieVector3 | null;
    /** Whether the camera keeps one pose over the whole shot. */
    readonly rests: boolean;
    /** The bound of its way. Null for a camera that rests and for one without a bound. */
    readonly course: ReturnType<typeof preparePlacementWay>;
  }
}
