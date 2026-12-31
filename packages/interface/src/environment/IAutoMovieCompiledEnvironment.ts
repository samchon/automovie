import type { IAutoMovieCompilerScope } from "../compiler";
import type { IAutoMovieEnvironment } from "./IAutoMovieEnvironment";

/**
 * Immutable snapshot of a checked environment at rest or at a selected pose.
 * Pass the snapshot itself to readers to retain its state across edits.
 */
export interface IAutoMovieCompiledEnvironment
  extends IAutoMovieEnvironment, IAutoMovieCompilerScope {
  /** Content identity of the checked layout. Products are requested independently. */
  readonly key: string;
}
