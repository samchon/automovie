import {
  AutoMovieGeometryCanonicalJson,
  AutoMovieGeometryPicture,
  AutoMovieGeometryTextDigest,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRig } from "@automovie/interface";

/**
 * Digest what a rig says, without the places in files where it was written.
 *
 * Numbers in typed arrays enter by the digest of their bytes, because the canonical text
 * has no form for them. A session admits an unchanged rig once, so nothing is kept here.
 */
export function digestRig(
  rig: IAutoMovieRig,
  structure?: string,
): Pick<IAutoMovieResolvedRig, "digest" | "structure"> {
  const stripped = strip(rig) as IAutoMovieRig;
  const digest = key(stripped);
  if (structure !== undefined) return { digest, structure };
  if (!stripped.links.some(({ drawn }) => drawn !== undefined)) return { digest };
  // Strip once, including any large typed arrays. The full digest still keys every clearance read.
  const links = stripped.links.map(({ drawn: _drawn, ...link }) => link);
  return { digest, structure: key({ ...stripped, links }) };
}

function key(rig: IAutoMovieRig): string {
  return AutoMovieGeometryTextDigest.sha256(
    AutoMovieGeometryCanonicalJson.canonicalize(rig),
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
