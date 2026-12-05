import { humanKnotRuleKnots } from "../internal/shape-curves/knot-rule/humanKnotRuleKnots";

/**
 * Where a family's station knots stand: at the part's landmarks, not where one person's trace needed them.
 *
 * A wall's fields are curves along its path through their values at the knots. A knot is spent where the form needs one: at the ends
 * of each run between two path centres, at each measurement site, and at each extremum of each outline between them (one maximum for
 * a belly, one minimum for a waist). Between two extrema an outline is monotone and a cubic carries it. Knots closer together than the
 * form they carry make the wall follow the small steps of its target, which show as level lines across the surface (3d-modeling's
 * lofting, on spacing a wall's knots at the scale of the form); the scale here is the section's own size, so two knots stand no closer
 * than a stated share of the section's mean reach there.
 *
 * Every knot is a place in a run, so a person's knots follow the person's segment lengths with the run.
 */
export namespace AutoMovieHumanKnotRule {
  /** What the rule reads of one family. */
  export interface IInput {
    /** The run ends along the path, mm, increasing: the first station, each interior path centre, the last station. */
    runs: readonly number[];

    /** The measurement sites' stations, mm. */
    sites: readonly number[];

    /** Each outline whose extrema take a knot, as a smooth function of the station, mm. */
    outlines: readonly ((station: number) => number)[];

    /** The section's mean reach by station, mm: the scale of the form. */
    reach: (station: number) => number;

    /** The least distance between two knots as a share of the mean reach where they stand. */
    share: number;

    /** The spacing the outlines are searched at, mm: finer than the narrowest belly to be found. */
    step: number;
  }

  /** One knot with why it stands. */
  export interface IKnot {
    /** Its station, mm. */
    station: number;

    /** What put it there. A run end and a site are kept whatever stands beside them. */
    basis: "run" | "site" | "extremum";
  }

  /**
   * The knots of a family: its run ends, its sites and its outlines' extrema, thinned so no two stand closer than the form's scale.
   *
   * @param input The runs, sites, outlines and scale.
   *
   * @evidence contracts/development/implementation.md#principled-implementation An extremum of a smooth outline is bracketed where its difference over one step changes sign and placed by ternary search inside the two steps round it, where the outline has one extremum when the step is finer than its narrowest belly. Thinning keeps run ends first, then sites, then extrema in station order, and drops a candidate nearer a kept knot than `share` times the mean reach at the candidate.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One scan an outline, one thinning pass by rank.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No station is a stored number of a person; fewer than two run ends, unordered runs, a site outside the runs and nonpositive scale, share or step are refused.
   * @evidence contracts/development/common.md#meaningful-documentation States units, which knots are always kept and what the share is a share of.
   * @evidence contracts/development/implementation.md#efficient-algorithms Each outline is read once a step and `HALVINGS` times an extremum.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure rule coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one array.
   */
  export function knots(input: IInput): IKnot[] {
    return humanKnotRuleKnots(input);
  }
}
