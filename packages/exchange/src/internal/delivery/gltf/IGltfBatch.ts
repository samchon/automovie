import type { IAutoMovieExportFile } from "@automovie/interface";

import type { IGltfDocument } from "./IGltfDocument";

/** Isolated scene documents in delivery order and their optional editorial clock. */
export interface IGltfBatch<T> {
  /** A single document at the root or one directory per shot occurrence. */
  readonly documents: IGltfDocument<T>[];

  /** Exact frame coverage for production deliveries only. */
  readonly manifest?: IAutoMovieExportFile;
}
