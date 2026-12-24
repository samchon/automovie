import type { IAutoMovieStagingResult } from "@automovie/interface";

import { describeProgram } from "../internal/motion-archive/describeProgram";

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
   * It covers the form of the bytes and the identity of the program. The fields of a
   * motion are part of the program, so the identity stands for them. A caller that
   * keeps files compares it before it opens one, and drops what was written in
   * another form. It never fails, reads no file and costs nothing that grows.
   */
  export function read(props: IProps): IAutoMovieStagingResult<string> {
    return { success: true, value: describeProgram(props.identity) };
  }
}
