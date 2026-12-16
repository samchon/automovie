import type { IAutoMovieExportRequest } from "./IAutoMovieExportRequest";
import type { IAutoMovieExportResource } from "./IAutoMovieExportResource";
import type { IAutoMovieExportSource } from "./IAutoMovieExportSource";

/**
 * Named exports of a production module shared by browser and Node delivery.
 * Importing the module must not acquire a generation or load any resource.
 */
export interface IAutoMovieExportModule {
  /** Authored delivery settings for hosts that select this module by path. */
  readonly exportRequest?: IAutoMovieExportRequest;

  /** Pin one immutable generation per successful acquisition. */
  readonly exportSource: IAutoMovieExportSource;

  /**
   * Read one approved asset from the captured generation or return null.
   * The writer requests only selected resources, in stable ID order, and
   * checks their lengths and digests before using the bytes. The host owns
   * access to the underlying storage. An asset ID is not a filesystem path.
   * Pass the optional host cancellation signal through to storage operations
   * and release any pending handles promptly when it aborts.
   */
  readonly resolveExportResource?: (
    asset: IAutoMovieExportResource,
    signal?: AbortSignal,
  ) => Promise<Uint8Array | null>;
}
