/**
 * An end stands clear on a floor, but its space's stated volume does not
 * reach the mover's height above the floor there.
 */
export interface IAutoMovieBuiltRouteLowHeadroom {
  /** Selects a refusal. */
  success: false;

  /** Selects the low-headroom refusal. */
  type: "low-headroom";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;

  /** What is wrong. */
  reason: string;

  /** How to fix it. */
  remedy: string;
}
