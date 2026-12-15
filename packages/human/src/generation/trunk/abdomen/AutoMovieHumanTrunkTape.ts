import type { IAutoMovieHumanTrunkTape } from "@automovie/interface";

import { HUMAN_TRUNK_TAPE_PHASES } from "../../../internal/trunk/trunk-tape/HUMAN_TRUNK_TAPE_PHASES";
import { humanTrunkTapeParent } from "../../../internal/trunk/trunk-tape/humanTrunkTapeParent";
import { humanTrunkTapeSolve } from "../../../internal/trunk/trunk-tape/humanTrunkTapeSolve";

/**
 * The trunk base's fullness at a tape site whose tape wraps the merged skin:
 * the chest tape over the breasts, the hip tape over the gluteal masses (ISO
 * 8559-1 5.3.4 and 5.3.13). A tape bridges every concavity, so it reads the
 * convex hull of the level cut through the base, masses and named parent cuts;
 * the base's common conic shoulder there is the root that puts that hull's
 * perimeter at the tape (#3047).
 *
 * The source cut at height y contains the base's original section, the masses'
 * original side curves and explicitly supplied original leg cuts. A leg cut
 * retains its own oblique chart and is not cast to an AP mass. The actual
 * straight AP declaration of each mass has world-Y up and a constant axis
 * height equal to this site. Its horizontal cut is therefore exactly the two
 * +/-v source loci, including the pole; no intermediate loft or final skin
 * supplies the cut. Each edge contributes its named/scalar-critical points and
 * 64 station intervals, while the base retains 512 angular samples. Their
 * polygon hull perimeter is a numerical approximation, not an exact
 * continuous-tape or final-merge certificate. Unsupported charts or another
 * cutting level retain a source diagnostic.
 *
 * The perimeter rises with the base's shoulder (the base's section grows
 * outward and the masses stay), so the root is bracketed by the base box's
 * valid shoulder range. An unreachable tape returns no solved shoulder and one
 * diagnostic; the caller retains its admitted original rather than authoring an
 * extreme failed estimate as a new source knot.
 */
export namespace AutoMovieHumanTrunkTape {
  /** Phases read on the base's section and on each mass. */
  export const PHASES = HUMAN_TRUNK_TAPE_PHASES;

  /**
   * Project one actual parent cut into tape points and matching provenance
   * without solving or constructing the parent again.
   */
  export function parent(
    name: string,
    records: IAutoMovieHumanTrunkTape.ParentRecords,
  ): NonNullable<IAutoMovieHumanTrunkTape.IInput["parents"]>[number] {
    return humanTrunkTapeParent(name, records);
  }

  /**
   * Solve the base's shoulder at the site.
   *
   * @param input The site, the base's box, the masses and the tape.
   * @returns The shoulder and the diagnostics.
   */
  export function solve(
    input: IAutoMovieHumanTrunkTape.IInput,
  ): IAutoMovieHumanTrunkTape.IResult {
    return humanTrunkTapeSolve(input);
  }
}
