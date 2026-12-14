import { AutoMovieCoreCanonicalJsonError } from "../../text/AutoMovieCoreCanonicalJsonError";

/*
 * JSON escape syntax can encode lone surrogates, but this protocol cannot.
 */
export function assertScalarString(value: string, role: string): void {
  for (let index: number = 0; index < value.length; ++index) {
    const unit: number = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      if (index + 1 >= value.length)
        throw new AutoMovieCoreCanonicalJsonError(
          "invalid-unicode",
          `${role} ends with a lone high surrogate`,
        );
      const trail: number = value.charCodeAt(index + 1);
      if (trail < 0xdc00 || trail > 0xdfff)
        throw new AutoMovieCoreCanonicalJsonError(
          "invalid-unicode",
          `a lone surrogate occurs in ${role}`,
        );
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff)
      throw new AutoMovieCoreCanonicalJsonError(
        "invalid-unicode",
        `a lone surrogate occurs in ${role}`,
      );
  }
}
