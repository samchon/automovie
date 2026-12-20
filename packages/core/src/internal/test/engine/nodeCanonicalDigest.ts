import { AutoMovieGeometryCanonicalJson } from "@automovie/geometry";
import { createHash } from "node:crypto";

/**
 * Hash the engine's canonical JSON UTF-8 text with Node SHA-256 and return the
 * existing lowercase sha256-prefixed digest. Hashing is independent of the
 * engine SHA implementation while canonicalization is intentionally shared.
 */
export function nodeCanonicalDigest(value: unknown): string {
  return `sha256:${createHash("sha256")
    .update(
      Buffer.from(AutoMovieGeometryCanonicalJson.canonicalize(value), "utf8"),
    )
    .digest("hex")}`;
}
