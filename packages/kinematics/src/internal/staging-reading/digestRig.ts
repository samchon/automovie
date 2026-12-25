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
 * has no form for them. A session admits an unchanged rig once, so nothing is kept here.
 */
export function digestRig(rig: IAutoMovieRig): string {
  return AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize(strip(rig)),
  );
}

function strip(value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  if (Array.isArray(value)) return value.map(strip);
  if (value instanceof Float64Array || value instanceof Uint32Array)
    return {
      array: value instanceof Float64Array ? "Float64Array" : "Uint32Array",
      length: value.length,
      digest: AutoMovieGeometryPicture.digestAutoMovieBytes(
        new Uint8Array(value.buffer, value.byteOffset, value.byteLength),
      ),
    };
  return Object.fromEntries(
    Object.entries(value).flatMap(([key, entry]) => (key === "location"
      ? []
      : [[key, strip(entry)]])),
  );
}
