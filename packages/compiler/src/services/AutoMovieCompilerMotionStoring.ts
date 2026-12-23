import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingCompilation, IAutoMovieStagingResult } from "@automovie/interface";

/** Write a compiled staging as bytes. */
export namespace AutoMovieCompilerMotionStoring {
  /** What is asked. */
  export interface IProps {
    /** The compiled staging. */
    readonly compilation: IAutoMovieStagingCompilation;

    /**
     * Identity of the program that compiled it. Bytes of another program are
     * refused when they are read.
     */
    readonly identity: string;

    /**
     * Greatest number of bytes. A larger answer is refused as `budget` before it
     * is written. Absent, no limit.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly maximumBytes?: number;
  }

  /**
   * Write motion and report so that they can be read again without the staging.
   *
   * Reading gives an equal value: every number is kept to the last bit. Equal
   * compilations give equal bytes. It writes no file; whoever calls it decides
   * where the bytes go. The cost grows with the curves and stored states.
   */
  export function store(props: IProps): IAutoMovieStagingResult<Uint8Array> {
    // @todo Write a header with version, identity and digest, then the lists and
    // number arrays. Takes, exports and a second start of a production read it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerMotionStoring.store", props);
  }
}
