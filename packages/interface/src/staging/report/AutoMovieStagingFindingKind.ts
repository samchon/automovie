import type { AutoMovieCompilerFindingKind } from "../../compiler/AutoMovieCompilerFindingKind";

/**
 * Why a service of the engine gives no result.
 *
 * Beside the failures that every part of the compiler shares:
 *
 * - `missing`: a rig or a staging does not state a value that this request needs.
 * - `conflict`: conditions that cannot hold together, all of them named.
 * - `missed`: something that the author required was not reached.
 * - `ambiguous`: a name or a leader has several meanings here.
 * - `budget`: the answer would be larger than the caller allows.
 * - `damaged`: stored bytes were cut or changed.
 * - `undecided`: the work reached its stated end without a proof of either answer.
 */
export type AutoMovieStagingFindingKind =
  | AutoMovieCompilerFindingKind
  | "missing"
  | "conflict"
  | "missed"
  | "ambiguous"
  | "budget"
  | "damaged"
  | "undecided";
