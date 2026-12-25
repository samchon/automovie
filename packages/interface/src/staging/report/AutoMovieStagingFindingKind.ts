import type { AutoMovieCompilerFindingKind } from "../../compiler/AutoMovieCompilerFindingKind";

/**
 * What is wrong with a result of the engine, or why there is none.
 *
 * Beside the faults that every part of the compiler shares:
 *
 * - `uncalculated`: this piece of a sound declaration is not calculated, because two things wait
 *   for each other or because what it needs is stated nowhere. What is played does without it, and
 *   the reason names what to state.
 * - `missing`: a rig or a staging does not state a value that this request needs. When a
 *   value was assumed in its place, the reason names it.
 * - `conflict`: conditions that cannot hold together, all of them named.
 * - `missed`: something that the author required was not reached.
 * - `ambiguous`: a name or a leader has several meanings here.
 * - `budget`: the answer would be larger than the caller allows.
 * - `damaged`: stored bytes were cut or changed.
 * - `undecided`: the work reached its stated end without a proof of either answer.
 */
export type AutoMovieStagingFindingKind =
  | AutoMovieCompilerFindingKind
  | "uncalculated"
  | "missing"
  | "conflict"
  | "missed"
  | "ambiguous"
  | "budget"
  | "damaged"
  | "undecided";
