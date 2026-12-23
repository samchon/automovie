import type {
  IAutoMovieConstraintError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "..";

/**
 * @todo Waits for the engine to fit cloth to curves the wearer declares and to
 *   release a body from any attachment. Then those curves, contact sites and
 *   attachments replace this type.
 */
export interface IAutoMovieCompilerHarmonicRelease {
  /** Release from rest at the first bottom crossing of an XY harmonic swing. */
  harmonicRelease(
    input: IAutoMovieCompilerHarmonicRelease.IInput,
  ): IAutoMovieResult<IAutoMovieCompilerHarmonicRelease.ILanding, IAutoMovieConstraintError, null>;
}

export namespace IAutoMovieCompilerHarmonicRelease {
  export interface IInput {
    /** Root-local hip offset in metres, with the entry root at world identity. */
    hips: IAutoMovieVector3;
    /** World pivot in metres, above the hips in the same XY plane. */
    pivot: IAutoMovieVector3;
    /** Nonnegative vertical fall in metres after release. */
    drop: number;
    /** Signed world Y adjustment in metres to the landing root. */
    floorOffset: number;
    /** Unit quaternion carrying the landing root's local axes into world space. */
    landingRotation: IAutoMovieQuaternion;
    /** Nonnegative seconds after landing. */
    settle: number;
  }

  export interface ILanding {
    /** World root position in metres at touchdown, including the floor adjustment. */
    landing: IAutoMovieVector3;
    /** Seconds from the initial rest to release. */
    release: number;
    /** Seconds from release to touchdown. */
    air: number;
    /** Seconds from the initial rest through settling. */
    seconds: number;
  }
}
