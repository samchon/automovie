import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieGeometryError } from "../validation/IAutoMovieGeometryError";

/** Result of updating a posed realistic Human instance. */
export type IAutoMovieHumanSkinInstanceUpdateResult = IAutoMovieResult<
  IAutoMovieHumanSkinInstanceUpdateResult.IRevision,
  IAutoMovieGeometryError,
  IAutoMovieHumanSkinInstanceUpdateResult.IRevision
>;

/** The applied or retained instance state. */
export namespace IAutoMovieHumanSkinInstanceUpdateResult {
  /** Revision after the update on success or the last accepted revision on failure. */
  export interface IRevision {
    revision: number;
  }
}
