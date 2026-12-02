import { AutoMovieEngineHingedArmSwivel } from "../AutoMovieEngineHingedArmSwivel";
import { hingedSwivelAhead } from "./hingedSwivelAhead";

/*
 * The cold swivel sweep of `hingedArmArticulation` decided by branch and bound
 * (Land and Doig 1960): the same candidates, local minima, refinements and
 * choice as the full sweep, with a step scored only when its value can still
 * matter.
 */
export namespace hingedSwivelBounded {
  /*
   * A candidate's comparator keys.
   */
  export interface IScore {
    /*
     * ROM overshoot plus obstruction, degrees; zero is legal.
     */
    overshoot: number;

    /*
     * A certified lower bound of the overshoot, known without reading it.
     */
    floor?: number;

    /*
     * Whether the overshoot is above 0, agreeing with it, where that is
     * cheaper to learn than the overshoot (`hingedSwivelAhead.legal`).
     */
    positive?: () => boolean;

    /*
     * The deviation, or its lower bound when `exact` is given.
     */
    deviation: number;

    /*
     * The exact deviation.
     */
    exact?: () => number;

    /*
     * A second key, unused by this search's policy.
     */
    tiebreak?: () => number;
  }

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
     * The one search's list of each admitted step's bracket bound, by sweep
     * step: a step's bracket is bounded once, whichever visit asks.
     */
    brackets: (number | undefined)[];

    /*
     * The one search's list of each step's own bound, by sweep step: read for
     * the neighbours of a visited legal step, once.
     */
    owns: (number | undefined)[];

    /*
     * Whether every swivel from `low` to `high` degrees is certain to
     * overshoot; none to refuse nothing.
     */
    refused: ((low: number, high: number) => boolean) | null;

    /*
     * A certified lower bound of the exact deviation of every candidate at a
     * swivel from `low` to `high` degrees.
     */
    bound: (low: number, high: number) => number;
  }

  /*
   * Prepare the sweep's choice over the branches, in their order.
   *
   * The steps of a branch are visited in the order of their bracket's bound
   * (the step and its refinement, a step either way), and the visit stops at
   * the first whose bound exceeds the least exact deviation of a legal
   * (zero-overshoot) candidate already read. A step not visited, and the
   * refinement of its bracket, are strictly behind that legal candidate, so
   * behind the full sweep's choice, and leaving strictly worse candidates out
   * of a first-of-equals choice changes nothing. Every candidate the full sweep
   * could choose has a bracket bound at most the final least deviation, so its
   * step is visited. A visited step decides whether it is a local minimum
   * against its two neighbours as the sweep does: a neighbour whose own bound
   * exceeds a legal step's exact deviation is behind it without being scored,
   * and any other neighbour is scored. The choice is then folded over the
   * scored steps and the visited minima's refinements in the sweep's own order,
   * so ties keep the same candidate.
   *
   * With a tie width (`tie`) the comparator ranks a deviation by its bucket of
   * that width and decides equal buckets by a second key this search has no
   * bound of. The same argument holds on the buckets: the bucket is monotone in
   * the deviation, so a bound whose bucket exceeds a legal candidate's exact
   * bucket marks candidates strictly behind it, and every step whose bracket
   * may hold a candidate of the least bucket is visited and its second key
   * read. The proof needs the comparator to be a total preorder, which the
   * buckets make it, and no first-candidate certificate: the articulation tests
   * that certificate itself before calling this.
   * Parameter fixed: The candidate order; the refinement; the comparator's tie
   * width when it has one.
   * Returns: A reader of the branches with their scorers, the search's lists,
   * refusals and bounds; and the exact deviation of a legal candidate the caller
   * read (`incumbent`), which starts the visit's stop: kept where the choice is
   * legal and no worse than it, every unvisited bracket then holding only
   * candidates strictly behind the choice, and dropped otherwise for the
   * visit without it. It returns the chosen candidate, none when every step is
   * refused, and whether any step was refused.
   */
  export function prepareSweep<T extends IScore>(
    fixed: ISweepFixed<T>,
  ): (props: ISweepProps<T>) => ISweepResult<T> {
    const { better, refine, tie }: ISweepFixed<T> = fixed;

    // The key the comparator ranks a deviation by: itself, or its bucket
    // under a tie width (`hingedSwivelAhead.prepareRank`). Monotone either way,
    // so a bound's key never exceeds its exact value's.
    const key: (deviation: number) => number =
      tie === undefined
        ? (deviation: number): number => deviation
        : hingedSwivelAhead.prepareRank(tie);

    // The least key of the legal candidates read, with one more.
    function noted(best: number, candidate: T): number {
      return hingedSwivelAhead.legal(candidate)
        ? Math.min(best, key(hingedSwivelAhead.exact(candidate)))
        : best;
    }

    // One visit of the branches, from the steps and refinements the search read
    // before it, to which it adds what it reads.
    function visit(
      branches: readonly IBranch<T>[],
      incumbent: number | undefined,
    ): ISweepResult<T> {
      let chosen: T | null = null;
      let skipped: boolean = false;
      let best: number = incumbent ?? Infinity;
      for (const branch of branches) {
        const {
          steps,
          refined,
          brackets: bracket,
          owns: own,
        }: IBranch<T> = branch;

        // The steps the refusal spares, as the sweep spares them.
        const out: boolean[] = [];
        const order: number[] = [];
        for (let step: number = 0; step < COUNT; ++step) {
          const angle: number = step * STEP;
          out[step] =
            branch.refused !== null &&
            branch.refused(angle - 2 * STEP, angle + 2 * STEP);
          if (out[step]) skipped = true;
        }
        // Only admitted brackets enter the visit.
        for (let step: number = 0; step < COUNT; ++step) {
          if (out[step]) continue;
          bracket[step] ??= branch.bound(step * STEP - STEP, step * STEP + STEP);
          order.push(step);
        }
        order.sort(
          (a: number, b: number): number => bracket[a]! - bracket[b]! || a - b,
        );
        const minima: boolean[] = [];
        for (const step of order) {
          if (key(bracket[step]!) > best) break;
          const here: T = steps[step] ?? branch.probe(step * STEP);
          steps[step] = here;
          best = noted(best, here);
          const before: number = (step + COUNT - 1) % COUNT;
          const after: number = (step + 1) % COUNT;
          if (out[before] || out[after]) continue;
          if (
            branch.refused !== null &&
            branch.refused(step * STEP - STEP, step * STEP + STEP)
          )
            continue;
          // A legal step is ahead of a neighbour without scoring it when that
          // neighbour's own bound already exceeds its exact deviation.
          const exact: number | undefined = hingedSwivelAhead.legal(here)
            ? key(hingedSwivelAhead.exact(here))
            : undefined;
          // Each neighbour, null where this step is ahead of it unscored.
          if (exact !== undefined)
            own[before] ??= branch.bound(before * STEP, before * STEP);
          const left: T | null =
            exact !== undefined && key(own[before]!) > exact
              ? null
              : (steps[before] ?? branch.probe(before * STEP));
          if (left !== null) {
            steps[before] = left;
            if (better(left, here)) continue;
          }
          if (exact !== undefined)
            own[after] ??= branch.bound(after * STEP, after * STEP);
          const right: T | null =
            exact !== undefined && key(own[after]!) > exact
              ? null
              : (steps[after] ?? branch.probe(after * STEP));
          if (right !== null) {
            steps[after] = right;
            if (better(right, here)) continue;
          }
          if (
            left !== null &&
            !better(here, left) &&
            right !== null &&
            !better(here, right)
          )
            continue;
          const least: T = refined[step] ?? refine(branch.probe, step * STEP);
          refined[step] = least;
          best = noted(best, least);
          minima[step] = true;
        }

        // The sweep's own first-of-equals choice over what was read.
        for (let step: number = 0; step < COUNT; ++step) {
          const scored: T | undefined = out[step] ? undefined : steps[step];
          if (scored === undefined) continue;
          if (chosen === null || better(scored, chosen)) chosen = scored;
          if (minima[step] === true) {
            const least: T = refined[step]!;
            if (better(least, chosen)) chosen = least;
          }
        }
      }
      return { chosen, skipped };
    }
    return (props: ISweepProps<T>): ISweepResult<T> => {
      // A legal candidate's exact deviation the caller has read off the sweep
      // (`incumbent`) stops the visit from the start, as one read here would.
      const incumbent: number | undefined =
        props.incumbent === undefined ? undefined : key(props.incumbent);
      const result: ISweepResult<T> = visit(props.branches, incumbent);

      // The incumbent is the caller's candidate, not necessarily one of the
      // sweep's: every bracket it left unvisited holds candidates strictly
      // behind it, so behind the choice only where the choice is legal and no
      // worse than it. Elsewhere the sweep decides without it, on the steps and
      // refinements already read.
      return incumbent !== undefined &&
        (result.chosen === null ||
          !hingedSwivelAhead.legal(result.chosen) ||
          key(hingedSwivelAhead.exact(result.chosen)) > incumbent)
        ? visit(props.branches, undefined)
        : result;
    };
  }

  /** The argument of `prepareSweep`. */
  export interface ISweepFixed<T extends IScore> {
    better: (a: T, b: T) => boolean;
    refine: (probe: (angle: number) => T, angle: number) => T;
    tie?: number;
  }

  /** The argument of the prepared sweep. */
  export interface ISweepProps<T extends IScore> {
    branches: readonly IBranch<T>[];
    incumbent?: number;
  }

  /** The result of the prepared sweep. */
  export interface ISweepResult<T extends IScore> {
    chosen: T | null;
    skipped: boolean;
  }
}

/*
 * The articulation's swivel step, degrees.
 */
const STEP: number = AutoMovieEngineHingedArmSwivel.STEP;

/*
 * The steps of a turn.
 */
const COUNT: number = Math.ceil(360 / STEP);
