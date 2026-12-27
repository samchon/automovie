import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readStored } from "../internal/motion-archive/readStored";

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
   * changed part, with its place in the bytes. The digests in the bytes tell that nothing
   * changed since the same program wrote them, so what it says of the motion is not tested
   * again. It never returns a part of a motion. Nothing is repaired. The cost grows with the
   * bytes.
   */
  export function load(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
    return readStored(props.bytes, props.identity);
  }
}
