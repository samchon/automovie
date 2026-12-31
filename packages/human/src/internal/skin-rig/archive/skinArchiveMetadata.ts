import { AutoMovieGeometrySha256DigestPattern } from "@automovie/geometry";

import { PREPARED_SKIN_PRODUCER } from "./PREPARED_SKIN_PRODUCER";

/**
 * What an archive of a prepared skin states of itself, for its reader and for the
 * host that keeps it.
 *
 * @throws {Error} If the identity is no content digest.
 */
export function skinArchiveMetadata(
  identity: string,
): Readonly<Record<"identity" | "producer" | "topology", string>> {
  if (!AutoMovieGeometrySha256DigestPattern.test(identity))
    throw new Error("Invalid prepared skin identity");
  return { identity, producer: PREPARED_SKIN_PRODUCER, topology: "directed-rows-v2" };
}
