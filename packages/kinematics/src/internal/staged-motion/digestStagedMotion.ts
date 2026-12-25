import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type { IAutoMovieStagedMotion } from "@automovie/interface";

/**
 * Digest everything that a player reads of a motion.
 *
 * A typed array enters by its type, its length and the digest of its bytes, so the last
 * bit of a number counts. A rig enters by its own digest, which leaves out where it was
 * written.
 */
export function digestStagedMotion(
  { digest: _, bodies, ...rest }: IAutoMovieStagedMotion,
): string {
  const plain: unknown = plainOf({
    ...rest,
    bodies: bodies.map((body) => ({ ...body, rig: body.rig.digest })),
  });
  return AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize(plain),
  );
}

function plainOf(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(plainOf);
  if (ArrayBuffer.isView(value))
    return {
      array: value.constructor.name,
      length: value.byteLength,
      digest: AutoMovieGeometryPicture.digestAutoMovieBytes(new Uint8Array(value.buffer, value.byteOffset, value.byteLength)),
    };
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, plainOf(entry)]),
  );
}
