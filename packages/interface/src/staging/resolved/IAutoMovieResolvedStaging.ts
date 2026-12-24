import type { IAutoMovieStaging } from "../IAutoMovieStaging";
import type { IAutoMovieResolvedBody } from "./IAutoMovieResolvedBody";
import type { IAutoMovieResolvedChoice } from "./IAutoMovieResolvedChoice";
import type { IAutoMovieResolvedCycle } from "./IAutoMovieResolvedCycle";
import type { IAutoMovieResolvedDuration } from "./IAutoMovieResolvedDuration";
import type { IAutoMovieResolvedMoment } from "./IAutoMovieResolvedMoment";
import type { IAutoMovieResolvedStatement } from "./IAutoMovieResolvedStatement";

/** A staging that was read, as all later work reads it. */
export interface IAutoMovieResolvedStaging {
  /**
   * The staging that was read. It is the declared one unless a part of that cannot be
   * read; then the part is changed or left out here, and a finding names it.
   */
  readonly staging: IAutoMovieStaging;

  /**
   * Places of the declared staging that `staging` does not have, as fields and numbers of
   * lists. Entries of a list behind such a place have another number there. Absent when
   * nothing was left out.
   */
  readonly leftOut?: readonly (readonly (string | number)[])[];

  /** The bodies in the order of the staging. */
  readonly bodies: readonly IAutoMovieResolvedBody[];

  /** Every moment. Number 0 is the begin of the staging and number 1 its end. */
  readonly moments: readonly IAutoMovieResolvedMoment[];

  /** Every declared bound between moments. */
  readonly durations: readonly IAutoMovieResolvedDuration[];

  /**
   * Every occurrence of a statement outside a choice, in the author's order and
   * then by pass.
   */
  readonly statements: readonly IAutoMovieResolvedStatement[];

  /**
   * Choices that no seed decides alone. Their groups are read when the moment
   * of choice has its second.
   */
  readonly choices: readonly IAutoMovieResolvedChoice[];

  /** Cycles whose passes are open until the times are known. */
  readonly cycles: readonly IAutoMovieResolvedCycle[];
}
