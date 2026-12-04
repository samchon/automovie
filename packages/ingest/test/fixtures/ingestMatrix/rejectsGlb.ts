import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { throwsError } from "../../../../../test/src/features/internal/predicates";
import { inspectGlb } from "./inspectGlb";

/** Assert a GLB field-specific refusal using independent container bytes. */
export function rejectsGlb(
  document: unknown,
  bin: Buffer | null,
  message: string,
  resolver?: (uri: string) => Uint8Array | null,
): boolean {
  return throwsError(
    (): IAutoMovieExternalModelInspection =>
      inspectGlb(document, bin, resolver),
    message,
  );
}
