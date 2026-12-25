import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import { lengthOf } from "../least-work/lengthOf";
import { CLOSING_ROUNDS } from "./CLOSING_ROUNDS";
import type { ILoopMeasure } from "./ILoopMeasure";
import type { IRigBox } from "./IRigBox";

/**
 * Bring all loops of a rig together near a point of a box, by the least change of its
 * parameters.
 *
 * These are Newton steps on what each loop misses. A parameter counts by the square of
 * its resolution, so that all of them move the parts alike, and the resolution is also
 * the step over which a slope is read. A step ends at the ends of the ranges. The steps
 * end when every loop is closed, or when they bring the loops no nearer.
 *
 * @param place Writes the places of all links at a point.
 * @param resolution Change of each parameter that moves the parts by one small length.
 * @param open Metres by which a loop may be open and count as closed.
 * @returns The nearest point that was found. It need not close the loops.
 *
 * @reference [J. Nocedal and S. J. Wright, Numerical Optimization (Springer, 2nd ed., 2006), Ch. 10.3](https://doi.org/10.1007/978-0-387-40065-5): damped Gauss-Newton (Levenberg-Marquardt) loop-closure iterations projected onto joint bounds.
 */
export function closeLoops(
  loops: readonly ILoopMeasure[],
  { domain }: IRigBox,
  place: (at: Float64Array, out: Float64Array) => void,
  links: number,
  resolution: Float64Array,
  start: Float64Array,
  open: number,
): Float64Array {
  const places: Float64Array = new Float64Array(7 * links);
  let at: Float64Array = start;
  let miss: readonly number[] = read(at);
  let closed: boolean = areClosed();
  for (let round: number = 0; round < CLOSING_ROUNDS && !closed; ++round) {
    /** What each parameter changes in all misses. One that moves nothing has no width. */
    const slopes: readonly (readonly number[])[] = domain.map((_, k) => {
      const step: number = resolution[k]!;
      if (step === Infinity) return miss.map(() => 0);
      const [less, more]: readonly [Float64Array, Float64Array] = [at.slice(), at.slice()];
      less[k]! -= step;
      more[k]! += step;
      const [before, after]: readonly [readonly number[], readonly number[]] = [read(less), read(more)];
      // Taken for one resolution, which is how a parameter is weighed.
      return after.map((value, row) => (value - before[row]!) / 2);
    });
    const stiffness: readonly (readonly number[])[] = miss.map((_, row) =>
      miss.map((__, other) =>
        slopes.reduce((sum, slope) => sum + slope[row]! * slope[other]!, 0),
      ),
    );
    const damping: number = DAMPING *
      stiffness.reduce((sum, line, row) => sum + line[row]!, 0);
    const pulls: readonly number[] | null = AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
      stiffness.map((line, row) =>
        line.map((value, other) => row === other ? value + damping : value),
      ),
      miss.map((value) => -value),
    );
    if (pulls === null) break;
    const next: Float64Array = at.map((value, k) => {
      const change: number = resolution[k] === Infinity
        ? 0
        : resolution[k]! * pulls.reduce((sum, pull, row) => sum + pull * slopes[k]![row]!, 0);
      return Math.min(Math.max(value + change, domain[k]!.from), domain[k]!.to);
    });
    const left: readonly number[] = read(next);
    if (!(lengthOf(left) < lengthOf(miss))) break;
    at = next;
    miss = left;
    closed = areClosed();
  }
  return at;

  /** Whether the pose that was placed last closes every loop. */
  function areClosed(): boolean {
    return loops.every((loop) => loop.read(places) <= open);
  }
  function read(point: Float64Array): readonly number[] {
    place(point, places);
    return loops.flatMap((loop) => loop.miss(places));
  }
}

/** Share of the stiffness of all directions that is added to each, so that a direction that is always kept asks for nothing. */
const DAMPING: number = 1e-12;
