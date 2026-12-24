/**
 * JSON-safe form of a computed diagnostic quantity; numeric members are finite.
 *
 * Sentinels distinguish computed nonfinite values from an unavailable `null`.
 * Diagnostic JSON keeps numeric values, not Float64 signed-zero bits, and every
 * member keeps its documented unit.
 */
export type AutoMovieDiagnosticNumber =
  | number
  | "NaN"
  | "+Infinity"
  | "-Infinity";
