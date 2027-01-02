import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IStore } from "./IStore";
import { digestBytes } from "./digestBytes";

/** Account for the canonical buffer while its digest is being read. */
export function digestContent(value: unknown, trial?: IStore["activeTrial"]): string {
  if (!trial) {
    return digestBytes(
      AutoMovieGeometryPlainContentOperations.encodePlainContent(value).bytes,
    );
  }
  const { bytes } = AutoMovieGeometryPlainContentOperations.encodePlainContent(value, undefined, undefined, trial);
  const release = trial.hold(bytes.buffer);
  try {
    trial.debit("operations", bytes.length);
    trial.debit("traversed", bytes.length);
    return digestBytes(bytes);
  } finally {
    release();
  }
}
