import type { IAutoMoviePartPoseRequest, IAutoMoviePartReader } from "../part-model";
import type { IAutoMovieModelReader } from "./IAutoMovieModelReader";

/**
 * Geometry and occurrence projections of one immutable session revision.
 *
 * Both services retain the same prepared state across edits, failed
 * preparations and session close. Each read evaluates the selected pose
 * without rebinding or rebuilding geometry. Missing projections produce
 * located findings. Closing the reader releases its snapshot and subsequent
 * reads report a stale reader.
 */
export interface IAutoMoviePreparedModelReader
  extends Readonly<IAutoMovieModelReader>, Readonly<IAutoMoviePartReader> {}

export namespace IAutoMoviePreparedModelReader {
  /** Omit `parts` to request no public ports or controls. */
  export interface IModelRequest extends IAutoMovieModelReader.IPreparation {
    readonly parts?: IAutoMoviePartPoseRequest;
  }

  /** Omit `model` to request only the joint table beside the part pose. */
  export interface IPartRequest extends IAutoMoviePartPoseRequest {
    readonly model?: IAutoMovieModelReader.IPreparation;
  }
}
