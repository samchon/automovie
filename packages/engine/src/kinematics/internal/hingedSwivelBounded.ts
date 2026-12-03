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
   * Bound contiguous groups before bounding individual brackets, in the
   * lower-bound order of FCL's distance traversal (`distanceRecurse`,
   * ae86ecde7880, `include/fcl/narrowphase/detail/traversal/traversal_recurse-inl.h`).
   * A group's interval includes each of its brackets, a step either way.
   * Stop at a group or bracket whose bound exceeds the least exact deviation
   * of a legal (zero-overshoot) candidate already read. The step and refinement
   * of a pruned bracket are strictly behind that candidate. Every candidate
   * the full sweep could choose has a group and bracket bound at most the
   * final least deviation, so its step is visited. A visited step checks for
   * a local minimum against both neighbours as the sweep does. A neighbour whose own bound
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
        const { steps, refined }: IBranch<T> = branch;

        // The steps the refusal spares, as the sweep spares them.
        const out: boolean[] = [];
        // A step's own bound is read only for the neighbours of a visited
        // legal step, once.
        const own: (number | undefined)[] = [];
        const refused: IBranch<T>["refused"] = branch.refused;
        if (refused !== null)
          for (let step: number = 0; step < COUNT; ++step) {
            const angle: number = step * STEP;
            if (!refused(angle - 2 * STEP, angle + 2 * STEP)) continue;
            out[step] = true;
            skipped = true;
          }
        const groups: IRange[] = [];
        for (let start: number = 0; start < COUNT; start += GROUP_SIZE) {
          let first: number = start;
          let last: number = Math.min(start + GROUP_SIZE, COUNT) - 1;
          while (first <= last && out[first]) ++first;
          if (first > last) continue;
          while (out[last]) --last;
          groups.push({
            first,
            last,
            bound: branch.bound(first * STEP - STEP, last * STEP + STEP),
          });
        }
        groups.sort(compareGroups);
        const bracket: number[] = [];
        const order: number[] = [];
        function compareBounds(a: number, b: number): number {
          return bracket[a]! - bracket[b]! || a - b;
        }
        const minima: boolean[] = [];
        for (const group of groups) {
          if (key(group.bound) > best) break;
          if (group.first === group.last) {
            readStep(group.first);
            continue;
          }
          order.length = 0;
          for (let step: number = group.first; step <= group.last; ++step) {
            if (out[step]) continue;
            const angle: number = step * STEP;
            bracket[step] = branch.bound(angle - STEP, angle + STEP);
            order.push(step);
          }
          order.sort(compareBounds);
          for (const step of order) {
            if (key(bracket[step]!) > best) break;
            readStep(step);
          }
        }

        function readStep(step: number): void {
          const here: T = steps[step] ?? branch.probe(step * STEP);
          steps[step] = here;
          const exact: number | undefined = hingedSwivelAhead.legal(here)
            ? key(hingedSwivelAhead.exact(here))
            : undefined;
          if (exact !== undefined) best = Math.min(best, exact);
          const before: number = (step + COUNT - 1) % COUNT;
          const after: number = (step + 1) % COUNT;
          if (out[before] || out[after]) return;
          if (
            refused !== null &&
            refused(step * STEP - STEP, step * STEP + STEP)
          )
            return;
          // A legal step is ahead of a neighbour without scoring it when that
          // neighbour's own bound already exceeds its exact deviation.
          // Each neighbour, null where this step is ahead of it unscored.
          if (exact !== undefined)
            own[before] ??= branch.bound(before * STEP, before * STEP);
          const left: T | null =
            exact !== undefined && key(own[before]!) > exact
              ? null
              : (steps[before] ?? branch.probe(before * STEP));
          if (left !== null) {
            steps[before] = left;
            if (better(left, here)) return;
          }
          if (exact !== undefined)
            own[after] ??= branch.bound(after * STEP, after * STEP);
          const right: T | null =
            exact !== undefined && key(own[after]!) > exact
              ? null
              : (steps[after] ?? branch.probe(after * STEP));
          if (right !== null) {
            steps[after] = right;
            if (better(right, here)) return;
          }
          if (
            left !== null &&
            !better(here, left) &&
            right !== null &&
            !better(here, right)
          )
            return;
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

/* Balance the number of group bounds against the cost of opening a group. */
const GROUP_SIZE: number = Math.ceil(Math.sqrt(COUNT));

/* A group of coarse steps, with the bound of the brackets it contains. */
interface IRange {
  first: number;
  last: number;
  bound: number;
}

/* Visit lower bounds first, with a group's first step breaking a tie. */
function compareGroups(a: IRange, b: IRange): number {
  return a.bound - b.bound || a.first - b.first;
}
