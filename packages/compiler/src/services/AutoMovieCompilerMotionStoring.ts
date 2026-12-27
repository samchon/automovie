import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { checkCompilation } from "../internal/motion-archive/checkCompilation";
import { writeStored } from "../internal/motion-archive/writeStored";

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
   *
   * A report of another motion is refused as `damaged` before anything is written. The motion
   * is written as the compiler gave it, which has tested it. So bytes that it gives can be read.
   */
  export function store(props: IProps): IAutoMovieStagingResult<Uint8Array> {
    const checked = checkCompilation(
      props.compilation,
      "AutoMovieCompilerMotionStoring.store",
    );
    return checked.success ? writeStored(props) : checked;
  }
}
