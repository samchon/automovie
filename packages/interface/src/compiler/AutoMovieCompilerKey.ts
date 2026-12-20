/**
 * SHA-256 digest of a canonical typed value.
 *
 * Prefix variable lengths, distinguish holes from undefined, preserve signed
 * zero and normalize NaNs at their own width. Encode only a view's visible
 * elements. See LLVM 7d9aa87dfaff, llvm/include/llvm/Support/HashBuilder.h
 * lines 118–201 for byte order and length framing.
 */
export type AutoMovieCompilerKey = string;
