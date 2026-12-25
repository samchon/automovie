import { AutoMovieGeometryCanonicalJsonError } from "../../text/AutoMovieGeometryCanonicalJsonError";

/**
 * Reject lone UTF-16 surrogates (`0xD800..0xDFFF`) so strings hold valid
 * Unicode scalar values before canonical serialization.
 *
 * @reference The Unicode Standard §3.9 (UTF-16 surrogate pairs `0xD800..0xDBFF`
 *   followed by `0xDC00..0xDFFF`); RFC 8259 §8.1.
 */
export function assertScalarString(value: string, role: string): void {
  for (let index: number = 0; index < value.length; ++index) {
    const unit: number = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      if (index + 1 >= value.length)
        throw new AutoMovieGeometryCanonicalJsonError(
          "invalid-unicode",
          `${role} ends with a lone high surrogate`,
        );
      const trail: number = value.charCodeAt(index + 1);
      if (trail < 0xdc00 || trail > 0xdfff)
        throw new AutoMovieGeometryCanonicalJsonError(
          "invalid-unicode",
          `a lone surrogate occurs in ${role}`,
        );
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff)
      throw new AutoMovieGeometryCanonicalJsonError(
        "invalid-unicode",
        `a lone surrogate occurs in ${role}`,
      );
  }
}
