import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingCompilation, IAutoMovieStagingResult } from "@automovie/interface";

/** Read a stored staging. */
export namespace AutoMovieCompilerMotionLoading {
  /** What is asked. */
  export interface IProps {
    /** The bytes. They are not changed and may be reused afterwards. */
    readonly bytes: Uint8Array;

    /** Identity of the program that reads them. */
    readonly identity: string;
  }

  /**
   * Read what was stored, or say why it cannot be used.
   *
   * It refuses bytes of another version or of another program, and as `damaged` a
   * changed part and numbers that point nowhere, each with its place in the bytes or
   * in the value. It never returns a part of a motion. Nothing is repaired. The cost
   * grows with the bytes.
   */
  export function load(props: IProps): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
    // @todo Check the header and the digest, then read the lists back. A
    // production that starts again plays its takes from it without a compile.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerMotionLoading.load", props);
  }
}
