import { AutoMovieGeometryPicture, AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IStore } from "./IStore";

/** Account for the canonical buffer while its digest is being read. */
export function digestContent(value: unknown, trial?: IStore["activeTrial"]): string {
  if (!trial) return AutoMovieGeometryPlainContentOperations.digestPlainContent(value);
  const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, trial);
  const release = trial.hold(bytes.buffer);
  try {
    trial.debit("operations", bytes.length);
    trial.debit("traversed", bytes.length);
    return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
  } finally {
    release();
  }
}
