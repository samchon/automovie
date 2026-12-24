import { canonicalize as canonicalizeInternal } from "../internal/canonical-json/canonicalize";

/** The Engine canonical JSON identity operation. */
export namespace AutoMovieGeometryCanonicalJson {
  /**
   * Encode data as compact automovie.canonical-json.v2 text.
   *
   * Object records use enumerable own string keys sorted by UTF-16 code
   * units, and arrays keep their index order. Undefined, function and symbol
   * entries are omitted from records and become null in arrays. Array holes
   * also become null. Numbers follow JSON spelling, including null for
   * nonfinite values.
   *
   * Accepted containers are arrays and plain records with data properties, and
   * the typed arrays of a mesh's streams, `Float32Array`, `Uint16Array` and
   * `Uint32Array`. A typed array has the text of a plain one of equal numbers.
   * Unsupported roots, bigint, cycles, accessor slots and lone surrogates
   * throw AutoMovieGeometryCanonicalJsonError. Repeated references outside the
   * active ancestry are encoded wherever they occur.
   */
  export function canonicalize(value: unknown): string {
    return canonicalizeInternal(value);
  }
}
