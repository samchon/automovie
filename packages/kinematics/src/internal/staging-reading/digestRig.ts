import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";

/**
 * Digest what a rig says, without the places in files where it was written.
 *
 * Numbers in typed arrays enter by the digest of their bytes, because the canonical text
 * has no form for them. A shape is made once and never changed, so its arrays are digested once,
 * however many rigs and readings hold them.
 */
export function digestRig(rig: IAutoMovieRig): string {
  return AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize(strip(rig)),
  );
}

/** Digests of the arrays that were met so far. */
const DIGESTS: WeakMap<Float64Array | Uint32Array, string> = new WeakMap();

function digestArray(array: Float64Array | Uint32Array): string {
  const known: string | undefined = DIGESTS.get(array);
  if (known !== undefined) return known;
  const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    new Uint8Array(array.buffer, array.byteOffset, array.byteLength),
  );
  DIGESTS.set(array, digest);
  return digest;
}

function strip(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(strip);
  if (value instanceof Float64Array || value instanceof Uint32Array)
    return {
      array: value instanceof Float64Array ? "Float64Array" : "Uint32Array",
      length: value.length,
      digest: digestArray(value),
    };
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, entry]) => (key === "location"
      ? []
      : [[key, strip(entry)]])),
  );
}
