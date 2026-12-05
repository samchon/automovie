import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A band of a self-loading pistol's lent to a revolver or a flintlock pistol,
 * whose own was not found, with what was searched.
 * Parameter band: The pistols' band.
 * Parameter what: What is borrowed.
 * Returns: The same range, provisional, labelled with its lender and the
 * search.
 */
export function borrowedHandgunBand(
  band: IAutoMovieArchetypeBand,
  what: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of(
    band.unit,
    band.minimum,
    band.maximum,
    `borrowed from the self-loading pistols' ${what} (${band.source}) because no revolver's or flintlock pistol's was found (searched: Colt's 1993 manual, Ruger's spec sheets, Gun Tests, Smith & Wesson's pages, Museums Victoria, Royal Museums Greenwich; records-firearms-revolver.md, records-firearms-flintlock.md)`,
    true,
  );
}
