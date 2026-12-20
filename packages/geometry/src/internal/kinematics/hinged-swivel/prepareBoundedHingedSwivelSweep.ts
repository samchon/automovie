import { AutoMovieGeometryHingedArmSwivel } from "../../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { COUNT } from "./COUNT";
import { GROUP_SIZE } from "./GROUP_SIZE";

import type { IHingedSwivelBoundedBranch } from "./IHingedSwivelBoundedBranch";
import type { IHingedSwivelBoundedSweepFixed } from "./IHingedSwivelBoundedSweepFixed";
import type { IHingedSwivelBoundedSweepProps } from "./IHingedSwivelBoundedSweepProps";
import type { IHingedSwivelBoundedSweepResult } from "./IHingedSwivelBoundedSweepResult";
import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import type { IRange } from "./IRange";
import { compareGroups } from "./compareGroups";
import { isHingedSwivelLegal } from "./isHingedSwivelLegal";
import { prepareHingedSwivelRank } from "./prepareHingedSwivelRank";
import { readExactHingedSwivelDeviation } from "./readExactHingedSwivelDeviation";

const HINGED_SWIVEL_SWEEP_STEP = AutoMovieGeometryHingedArmSwivel.STEP;

/**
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
export function prepareBoundedHingedSwivelSweep<T extends IHingedSwivelScore>(
  fixed: IHingedSwivelBoundedSweepFixed<T>,
): (
  props: IHingedSwivelBoundedSweepProps<T>,
) => IHingedSwivelBoundedSweepResult<T> {
  const { better, refine, tie }: IHingedSwivelBoundedSweepFixed<T> = fixed;

  // The key the comparator ranks a deviation by: itself, or its bucket
  // under a tie width (`prepareHingedSwivelRank`). Monotone either way,
  // so a bound's key never exceeds its exact value's.
  const key: (deviation: number) => number =
    tie === undefined
      ? (deviation: number): number => deviation
      : prepareHingedSwivelRank(tie);

  // The least key of the legal candidates read, with one more.
  function noted(best: number, candidate: T): number {
    return isHingedSwivelLegal(candidate)
      ? Math.min(best, key(readExactHingedSwivelDeviation(candidate)))
      : best;
  }

  // One visit of the branches, from the steps and refinements the search read
  // before it, to which it adds what it reads.
  function visit(
    branches: readonly IHingedSwivelBoundedBranch<T>[],
    incumbent: number | undefined,
  ): IHingedSwivelBoundedSweepResult<T> {
    let chosen: T | null = null;
    let skipped: boolean = false;
    let best: number = incumbent ?? Infinity;
    for (const branch of branches) {
      const { steps, refined }: IHingedSwivelBoundedBranch<T> = branch;

      // The steps the refusal spares, as the sweep spares them.
      const out: boolean[] = [];
      // A step's own bound is read only for the neighbours of a visited
      // legal step, once.
      const own: (number | undefined)[] = [];
      const refused: IHingedSwivelBoundedBranch<T>["refused"] = branch.refused;
      if (refused !== null)
        for (let step: number = 0; step < COUNT; ++step) {
          const angle: number = step * HINGED_SWIVEL_SWEEP_STEP;
          if (
            !refused(
              angle - 2 * HINGED_SWIVEL_SWEEP_STEP,
              angle + 2 * HINGED_SWIVEL_SWEEP_STEP,
            )
          )
            continue;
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
          bound: branch.bound(
            first * HINGED_SWIVEL_SWEEP_STEP - HINGED_SWIVEL_SWEEP_STEP,
            last * HINGED_SWIVEL_SWEEP_STEP + HINGED_SWIVEL_SWEEP_STEP,
          ),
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
          const angle: number = step * HINGED_SWIVEL_SWEEP_STEP;
          bracket[step] = branch.bound(
            angle - HINGED_SWIVEL_SWEEP_STEP,
            angle + HINGED_SWIVEL_SWEEP_STEP,
          );
          order.push(step);
        }
        order.sort(compareBounds);
        for (const step of order) {
          if (key(bracket[step]!) > best) break;
          readStep(step);
        }
      }

      function readStep(step: number): void {
        const here: T = steps[step] ??
          branch.probe(step * HINGED_SWIVEL_SWEEP_STEP);
        steps[step] = here;
        // Skip the legality check here when `here`'s deviation already exceeds
        // `best`: it cannot lower `best`, and any comparison below checks
        // legality only if needed.
        const exact: number | undefined =
          key(here.deviation) <= best &&
          key(readExactHingedSwivelDeviation(here)) <= best &&
          isHingedSwivelLegal(here)
            ? key(readExactHingedSwivelDeviation(here))
            : undefined;
        if (exact !== undefined) best = Math.min(best, exact);
        const before: number = (step + COUNT - 1) % COUNT;
        const after: number = (step + 1) % COUNT;
        if (out[before] || out[after]) return;
        if (
          refused !== null &&
          refused(
            step * HINGED_SWIVEL_SWEEP_STEP - HINGED_SWIVEL_SWEEP_STEP,
            step * HINGED_SWIVEL_SWEEP_STEP + HINGED_SWIVEL_SWEEP_STEP,
          )
        )
          return;
        // A legal step is ahead of a neighbour without scoring it when that
        // neighbour's own bound already exceeds its exact deviation.
        // Each neighbour, null where this step is ahead of it unscored.
        if (exact !== undefined)
          own[before] ??= branch.bound(
            before * HINGED_SWIVEL_SWEEP_STEP,
            before * HINGED_SWIVEL_SWEEP_STEP,
          );
        const left: T | null =
          exact !== undefined && key(own[before]!) > exact
            ? null
            : (steps[before] ?? branch.probe(before * HINGED_SWIVEL_SWEEP_STEP));
        if (left !== null) {
          steps[before] = left;
          if (better(left, here)) return;
        }
        if (exact !== undefined)
          own[after] ??= branch.bound(
            after * HINGED_SWIVEL_SWEEP_STEP,
            after * HINGED_SWIVEL_SWEEP_STEP,
          );
        const right: T | null =
          exact !== undefined && key(own[after]!) > exact
            ? null
            : (steps[after] ?? branch.probe(after * HINGED_SWIVEL_SWEEP_STEP));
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
        const least: T =
          refined[step] ??
            refine(branch.probe, step * HINGED_SWIVEL_SWEEP_STEP);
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
  return (
    props: IHingedSwivelBoundedSweepProps<T>,
  ): IHingedSwivelBoundedSweepResult<T> => {
    // A caller-supplied strict cutoff prunes every bracket above it with no
    // fallback visit; an incumbent seed starts the visit's stop and falls back
    // to an unbounded visit if nothing legal beats it.
    const cutoff: number | undefined =
      props.cutoff === undefined ? undefined : key(props.cutoff);
    const incumbent: number | undefined =
      props.incumbent === undefined ? undefined : key(props.incumbent);
    const initial: number | undefined =
      cutoff !== undefined && incumbent !== undefined
        ? Math.min(cutoff, incumbent)
        : (cutoff ?? incumbent);
    const result: IHingedSwivelBoundedSweepResult<T> = visit(
      props.branches,
      initial,
    );
    if (cutoff !== undefined) return result;

    // The incumbent is the caller's candidate, not necessarily one of the
    // sweep's: every bracket it left unvisited holds candidates strictly
    // behind it, so behind the choice only where the choice is legal and no
    // worse than it. Elsewhere the sweep decides without it, on the steps and
    // refinements already read.
    return incumbent !== undefined &&
      (result.chosen === null ||
        !isHingedSwivelLegal(result.chosen) ||
        key(readExactHingedSwivelDeviation(result.chosen)) > incumbent)
      ? visit(props.branches, undefined)
      : result;
  };
}
