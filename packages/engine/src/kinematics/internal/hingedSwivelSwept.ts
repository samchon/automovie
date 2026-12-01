import { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";

/*
 * The full cold swivel sweep of `hingedArmArticulation`: every step a certified
 * refusal does not spare is scored, every local minimum refined, and the first
 * of the best kept; and the sweep's first-candidate certificate, which
 * `hingedSwivelBounded`'s caller tests the same way.
 */
export namespace hingedSwivelSwept {
  /*
   * One bend branch of the sweep.
   */
  export interface IBranch<T> {
    /*
     * The actual scorer at a swivel, degrees.
     */
    probe: (angle: number) => T;

    /*
     * The one search's list of scored steps, by sweep step.
     */
    steps: (T | undefined)[];

    /*
     * The one search's list of refinements, by the step whose bracket they
     * refine.
     */
    refined: (T | undefined)[];

    /*
     * Whether every swivel from `low` to `high` degrees is certain to
     * overshoot; none to refuse nothing.
     */
    refused: ((low: number, high: number) => boolean) | null;
  }

  /*
   * The first candidate the sweep scores, in branch and step order: the first
   * step whose swivels within two steps of it are not all refused.
   * Parameter branches: The branches, in the sweep's order.
   * Returns: That candidate, listed at its branch's step, and whether a step
   * before it was refused; no candidate when every step of every branch is
   * refused.
   */
  export function first<T>(branches: readonly IBranch<T>[]): IFirstResult<T> {
    let skipped: boolean = false;
    for (const branch of branches)
      for (let step: number = 0; step * STEP < 360; ++step) {
        const angle: number = step * STEP;
        if (
          branch.refused !== null &&
          branch.refused(angle - 2 * STEP, angle + 2 * STEP)
        ) {
          skipped = true;
          continue;
        }
        const candidate: T = branch.steps[step] ?? branch.probe(angle);
        branch.steps[step] = candidate;
        return { candidate, skipped };
      }
    return { candidate: null, skipped };
  }

  /*
   * Prepare the sweep's choice over the branches, in their order.
   *
   * A step is skipped when the swivels within two steps of it are refused, and
   * a step whose bracket (a step either way) is refused, or one of whose
   * neighbours was skipped, is not refined. Every local minimum of the scored
   * steps is refined, not only the best step: a legal sliver narrower than one
   * step shows in the sweep only as a dip of the overshoot, and of two basins
   * the one that is truly better must win, not the one whose sample fell nearer
   * its bottom. A step level with both neighbours has nothing to refine. The
   * first scored candidate ends the search when the caller's certificate
   * accepts it (`certified`).
   * Parameter fixed: The candidate order; the refinement; the first candidate's
   * certificate when the caller has one.
   * Returns: A reader of the branches with their scorers, the search's lists and
   * refusals: the chosen candidate, none when every step is refused, and whether
   * any step was refused before the search ended.
   */
  export function prepareSweep<T>(
    fixed: ISweepFixed<T>,
  ): (branches: readonly IBranch<T>[]) => ISweepResult<T> {
    const { better, refine, certified }: ISweepFixed<T> = fixed;
    return (branches: readonly IBranch<T>[]): ISweepResult<T> => {
      let chosen: T | null = null;
      let skipped: boolean = false;
      let opening: boolean = true;
      for (const branch of branches) {
        const swept: (T | null)[] = [];
        for (let step: number = 0; step * STEP < 360; ++step) {
          const angle: number = step * STEP;
          const out: boolean =
            branch.refused !== null &&
            branch.refused(angle - 2 * STEP, angle + 2 * STEP);
          if (out) {
            skipped = true;
            swept.push(null);
            continue;
          }
          const candidate: T = branch.steps[step] ?? branch.probe(angle);
          branch.steps[step] = candidate;
          if (opening && certified !== undefined && certified(candidate))
            return { chosen: candidate, skipped };
          opening = false;
          swept.push(candidate);
        }
        for (let step: number = 0; step < swept.length; ++step) {
          const at: T | null = swept[step]!;
          if (at === null) continue;
          const before: T | null =
            swept[(step + swept.length - 1) % swept.length]!;
          const after: T | null = swept[(step + 1) % swept.length]!;
          if (chosen === null || better(at, chosen)) chosen = at;
          if (before === null || after === null) continue;
          if (
            branch.refused !== null &&
            branch.refused(step * STEP - STEP, step * STEP + STEP)
          )
            continue;
          if (better(before, at) || better(after, at)) continue;
          if (!better(at, before) && !better(at, after)) continue;
          const least: T =
            branch.refined[step] ?? refine(branch.probe, step * STEP);
          branch.refined[step] = least;
          if (better(least, chosen)) chosen = least;
        }
      }
      return { chosen, skipped };
    };
  }

  /** The result of `first`. */
  export interface IFirstResult<T> {
    candidate: T | null;
    skipped: boolean;
  }

  /** The argument of `prepareSweep`. */
  export interface ISweepFixed<T> {
    better: (a: T, b: T) => boolean;
    refine: (probe: (angle: number) => T, angle: number) => T;
    certified?: (candidate: T) => boolean;
  }

  /** The result of the prepared sweep. */
  export interface ISweepResult<T> {
    chosen: T | null;
    skipped: boolean;
  }
}

/*
 * The articulation's swivel step, degrees.
 */
const STEP: number = AutoMovieEngineHingedArmSwivel.STEP;
