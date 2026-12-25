import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

/** The choices that decide which parts and joints a siege engine has. */
export interface ISiegeEngineProps
  extends Pick<
    AutoMovieArchetypeSiegeEngine.IParams,
    "kind" | "location" | "id" | "colors"
  > {
  /** Whether a box hangs from the short arm. */
  boxed: boolean;

  /** Whether the pouch hangs beyond the arm's tip. */
  slung: boolean;

  /** Whether the arm can turn below level. */
  hasReverse: boolean;
}
