import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

/** Name the form in which compiled stagings are stored. */
export namespace AutoMovieCompilerMotionLayout {
  /** What is asked. */
  export interface IProps {
    /**
     * Identity of the program that stores and reads. It has to change with every
     * change of that program, because it stands for all fields that are written.
     */
    readonly identity: string;
  }

  /**
   * Give a digest that changes whenever stored bytes could no longer be read.
   *
   * It covers the version of the form, the fields that are written and the identity
   * of the program. A caller that keeps files compares it before it opens one, and
   * drops what was written in another form. It reads no file and costs nothing that
   * grows.
   */
  export function read(props: IProps): IAutoMovieStagingResult<string> {
    // @todo Digest the version, the list of written fields and the identity. The
    // host tells with it which of its stored takes are still good.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerMotionLayout.read", props);
  }
}
