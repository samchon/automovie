import type { IAutoMovieExternalModelInspection } from "@automovie/interface";

import { throwsError } from "../../../../../test/src/features/internal/predicates";
import { humanoidResolver } from "./humanoidResolver";
import { inspect } from "./inspect";
import { resolveOnlyBuffer } from "./resolveOnlyBuffer";

/** Assert a field-specific inspector refusal through the shared error predicate. */
export function rejects(
  document: unknown,
  message: string,
  profile: string = "gltf-static-v1",
  resolver?: (uri: string) => Uint8Array | null,
): boolean {
  return throwsError(
    (): IAutoMovieExternalModelInspection =>
      inspect(
        document,
        profile,
        resolver ??
          (profile === "gltf-humanoid-v1"
            ? humanoidResolver
            : resolveOnlyBuffer),
      ),
    message,
  );
}
