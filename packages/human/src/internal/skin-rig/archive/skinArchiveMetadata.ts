import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";

import { PREPARED_SKIN_PRODUCER } from "./PREPARED_SKIN_PRODUCER";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";

/**
 * What an archive of a prepared skin states of itself, for its reader and for the
 * host that keeps it.
 *
 * @throws {Error} If the identity is no content digest.
 */
export function skinArchiveMetadata(
  identity: string,
): Readonly<Record<"version" | "identity" | "producer", string>> {
  if (!AutoMovieGeometrySha256DigestPattern.test(identity))
    throw new Error("Invalid prepared skin identity");
  return {
    version: String(PREPARED_SKIN_VERSION),
    identity,
    producer: PREPARED_SKIN_PRODUCER,
  };
}
