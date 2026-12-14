import type { IHingedSwivelPoleSearchFixed } from "./IHingedSwivelPoleSearchFixed";
import type { IHingedSwivelPoleSearchProps } from "./IHingedSwivelPoleSearchProps";

/**
 * Prepare the search of every branch from its pole.
 * Parameter fixed: The ordering, the refinement, the step and whether the score
 * is the start's term alone.
 * Returns: A reader of the branches and the start (read by each branch's
 * place): the best branch result; null when a branch has no pole (a straight
 * limb), so the caller's general search decides.
 */
export function prepareHingedSwivelPoleSearch<T>(
  fixed: IHingedSwivelPoleSearchFixed<T>,
): (props: IHingedSwivelPoleSearchProps<T>) => T | null {
  const { better, refine, step, direct }: IHingedSwivelPoleSearchFixed<T> = fixed;
  return (props: IHingedSwivelPoleSearchProps<T>): T | null => {
    let best: T | null = null;
    for (const [place, branch] of props.branches.entries()) {
      const peak: number | null = props.pole(place);
      if (peak === null) return null;

      // The nearest swivel from the peak whose two-step bracket the range does
      // not certainly refuse. Two at the same distance, one either way, are
      // both scored and the better kept, so a request whose swivel runs the
      // other way (a mirror image) chooses the mirrored start.
      let at: number = peak;
      let here: T | null = null;
      for (let k: number = 0; here === null && k * step <= 180; ++k)
        for (const angle of k === 0
          ? [peak]
          : [peak - k * step, peak + k * step]) {
          if (
            branch.refused !== null &&
            branch.refused(angle - step, angle + step)
          )
            continue;
          const scored: T = branch.probe(angle);
          if (here === null || better(scored, here)) {
            at = angle;
            here = scored;
          }
        }
      if (here === null) continue;

      // A score that is the start's own term alone is least at the start
      // when nothing refused it: Tolani's selection, the admissible swivel
      // nearest the desired one, with no further candidate.
      if (direct === true && at === peak) {
        if (best === null || better(here, best)) best = here;
        continue;
      }

      // Downhill one step at a time toward the better neighbour, read on
      // both sides first so the direction depends on the scores alone, then
      // the refinement of the bracket around the step reached.
      const below: T = branch.probe(at - step);
      const above: T = branch.probe(at + step);
      const direction: number =
        better(above, here) && !better(below, above)
          ? 1
          : better(below, here)
            ? -1
            : 0;
      if (direction !== 0) {
        at += direction * step;
        here = direction === 1 ? above : below;

        // A pattern search: steps doubling while the score improves, then
        // halving back to one step, either way at each size and the walk's
        // own direction first, so a start far from its minimum costs scores
        // in the logarithm of the distance rather than one per step.
        let size: number = 2 * step;
        let travelled: number = step;
        while (travelled + size <= 360) {
          const next: T = branch.probe(at + direction * size);
          if (!better(next, here)) break;
          at += direction * size;
          here = next;
          travelled += size;
          size *= 2;
        }
        for (size /= 2; size >= step; size /= 2)
          for (const way of [direction, -direction]) {
            const next: T = branch.probe(at + way * size);
            if (better(next, here)) {
              at += way * size;
              here = next;
              break;
            }
          }
      }
      const refined: T = refine(branch.probe, at);
      const kept: T = better(here, refined) ? here : refined;
      if (best === null || better(kept, best)) best = kept;
    }
    return best;
  };
}
