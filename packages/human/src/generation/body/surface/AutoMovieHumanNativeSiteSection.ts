import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanNativeSiteSectionSolve } from "../../../internal/calibration/native-site-section/humanNativeSiteSectionSolve";
import type { AutoMovieHumanNativeSiteReaches } from "./AutoMovieHumanNativeSiteReaches";

/**
 * One section at a measurement site solved from the site's measures: its extremes carried to the person's four reaches about the
 * site's centre, then its fullness closed on the person's girth.
 *
 * This is the one place the two laws meet, for every family alike: a section's field vector and its layout go in, the same layout's
 * vector comes out. The reaches move the extremes and nothing else (`AutoMovieHumanNativeSiteReaches.extreme`); medians and shoulders
 * are shares and are carried as they are; the girth, where the site has one, then moves those shares together until the section's taut
 * tape measures it (`AutoMovieHumanNativeGirthClosure.solve`). So a girth alone changes fullness and no reach, a breadth or a depth
 * alone changes its reaches and leaves the shares, and a section whose reaches and girth are its own comes back as given.
 *
 * Limit: the layout holds extremes and medians only (`limb`, `bilateral`, `lens` at any depth), which is every family of the body
 * below the head as stored. An inflection's turn and a feature's offset are not carried by an axis-aligned map of the extremes alone;
 * a layout that holds one is refused by name until its anchors have their own law.
 */
export namespace AutoMovieHumanNativeSiteSection {
  /** A site's measures as the section takes them. */
  export interface ISite {
    /** The point the reaches are measured from, in the section's chart, mm: where the skeleton crosses the section's plane. */
    centre: AutoMovieVector2Tuple;

    /** The reaches the given section was laid at. */
    from: AutoMovieHumanNativeSiteReaches.IReaches;

    /** The person's reaches. */
    to: AutoMovieHumanNativeSiteReaches.IReaches;

    /** The person's girth at the site, a taut tape's length, mm; absent, the shares stay. */
    girth?: number;
  }

  /** A section solved at its site. */
  export interface ISolved {
    /** The section's field vector on the same layout. The given array itself when nothing moved. */
    values: readonly number[];

    /** The scalar the girth added to every fullness share's logit; zero where no girth was given or the tape already measured it. */
    fullness: number;
  }

  /**
   * The section at a site.
   *
   * @param values The section's field vector as laid at `site.from`.
   * @param layout Its layout: extremes and medians only.
   * @param site The centre, both sets of reaches and the girth.
   */
  export function solve(
    values: readonly number[],
    layout: IAutoMovieHumanConicSection.ILayout,
    site: ISite,
  ): ISolved {
    return humanNativeSiteSectionSolve(values, layout, site);
  }
}
