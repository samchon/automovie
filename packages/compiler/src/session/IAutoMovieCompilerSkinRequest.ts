import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IAutoMovieCompilerStorage } from "./IAutoMovieCompilerStorage";

/** Prepare one resolved skin in a child owned by the host. */
export interface IAutoMovieCompilerSkinRequest {
  /** Fingerprint of the resolved SDK sources used by the child. */
  readonly sdkIdentity: string;
  readonly preparation: IAutoMovieModelProducts.ISkinPreparation;
  /** Share this storage object across requests to share in-flight work. */
  readonly storage: IAutoMovieCompilerStorage;
  /**
   * Maximum accepted archive length in bytes.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly maximumBytes: number;
  /** Queue after existing work and bypass previously stored bytes. */
  readonly replace?: boolean;
  /** Stop the child on abort. A failed run receives no automatic retry. */
  readonly run: (
    preparation: IAutoMovieModelProducts.ISkinPreparation,
    signal: AbortSignal,
  ) => Promise<IAutoMovieModelProducts.ISkinArchive | IAutoMovieCompilerSkinRequest.IFailure>;
}

export declare namespace IAutoMovieCompilerSkinRequest {
  export interface IFailure {
    readonly type: "build" | "spawn" | "timeout" | "exit" | "report";
    readonly message: string;
  }
}
